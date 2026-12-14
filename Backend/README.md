# Booking API

Use Node.js 24. Run the commands below from `Backend/`.

```powershell
npm ci
if (!(Test-Path .env)) { Copy-Item .env.example .env }
```

Set `MONGODB_URI` in `.env` to the Atlas connection string for a database user with read and write access to `MONGODB_DATABASE`. The connecting host must be on the Atlas project's IP access list. Keep the connection string in `.env` or an environment variable.

```powershell
npm start
```

The API listens at `http://127.0.0.1:3001` by default. It connects to MongoDB and creates the booking indexes before accepting requests. A local MongoDB URI can be used for development.

## Submit a booking

Send `POST /api/v1/bookings` with `Content-Type: application/json` and a randomly generated `Idempotency-Key`, such as a UUID. Reuse the same key when retrying the same submission after a timeout or network error.

```json
{
  "fullName": "Alex Nguyen",
  "email": "client@example.com",
  "phone": { "country": "GB", "number": "020 7946 0958" },
  "consent": true,
  "style": "fineline"
}
```

The client supplies the country as a two-letter region code. The server stores the international number and the consent timestamp and creates a booking with status `received`. Optional fields include `contactChannel` (`phone`, `email`, `whatsapp` or `zalo`), `style`, `preferredDate` (`YYYY-MM-DD` in the studio time zone) and `description`. A preferred date records a request from the customer. The studio confirms appointments directly.

```json
{
  "reference": "KIM-550e8400-e29b-41d4-a716-446655440000",
  "status": "received",
  "submittedAt": "2027-01-10T03:42:00.000Z"
}
```

The first successful submission returns `201`. An identical replay returns `200` with the original receipt. Reusing a key for different contact data returns `409`. Invalid contact fields return `422` with error codes keyed by field name.

## Studio email notifications

The API saves a pending email notification with each new booking and returns the receipt as soon as MongoDB acknowledges the write. Run the worker separately from the API.

Set these values in `Backend/.env` (use a test mailbox for `BOOKING_EMAIL_TO` while testing):

```dotenv
SMTP_URL=smtps://smtp-user:smtp-password@smtp.example.com:465
BOOKING_EMAIL_FROM=booking@example.com
BOOKING_EMAIL_TO=studio-test@example.com
```

Use the SMTP provider's verified sender address. Percent-encode special characters in the SMTP username or password. `smtps://` uses TLS from the start. `smtp://` requires STARTTLS, except for an unauthenticated test server on `127.0.0.1`.

```powershell
npm run worker:email
```

The worker emails the booking reference, received time and a link to the protected detail page. The email link uses `ADMIN_ORIGIN`. The worker polls the configured database for pending bookings, including bookings submitted while the worker was offline. Use a test database and synthetic contacts when testing email delivery.

After a failed attempt, the worker retries after 1 minute and then 5 minutes. After three attempts, the notification is marked `failed` and the booking remains available. An admin can retry from the booking detail page. An operator can also requeue a failed notification by reference while the worker is running:

```powershell
npm run worker:email -- --retry KIM-550e8400-e29b-41d4-a716-446655440000
```

The worker reuses the same `Message-ID`. SMTP can still deliver a duplicate email if the provider accepted the message and the acknowledgment was lost. The booking remains a single record.

## Booking administration

Create an admin account once from `Backend/`. The command reads the password from the current process environment and stores a salted hash. It reports an error if the account already exists.

```powershell
$env:ADMIN_EMAIL = Read-Host 'Admin email'
$env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', (Read-Host 'Admin password, at least 12 characters' -AsSecureString)).Password
try { npm run admin:create } finally { Remove-Item Env:ADMIN_PASSWORD, Env:ADMIN_EMAIL }
```

Run `npm start` from `Backend/` and `npm run dev` from `UI/`, then open `http://localhost:5173/admin/`. Vite proxies `/api/v1` to `http://127.0.0.1:3001`. If the UI origin or API port differs in development, update `ADMIN_ORIGIN` in `Backend/.env` and, for an alternate API port, set `API_TARGET` before starting Vite.

For an HTTPS environment, serve the UI and `/api/v1` under the same origin and set `ADMIN_ORIGIN` to that origin without a trailing slash. Sessions expire after eight hours. The login limiter counts failed attempts by the IP seen by the API process.

The dashboard shows totals and filters by status. Select a booking reference to open `/admin/?booking=<reference>` for contact information, request details and the email delivery status. Bookings progress from received to contacted, confirmed and closed. Staff can also close a request when the customer cancels or the studio stops processing it. Legacy declined, cancelled and completed bookings appear under Closed.

## Public gallery

Set `CLOUDINARY_URL` or `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY` and `CLOUDINARY_API_SECRET` in `Backend/.env`. Use the **Manage portfolio** link in admin to upload a draft, edit the style, descriptions and display order, and publish or hide it. A previously shared public Cloudinary URL can remain accessible after the work is hidden from the gallery.

A studio operator can also publish an approved image from `Backend/` using the command line:

```powershell
npm run gallery:upload -- --file "D:\Photos\branch.jpg" --style fineline --alt-vi "Hình xăm cành lá" --alt-en "Botanical sprig tattoo" --sort 10
```

The command accepts JPEG, PNG and WebP files up to 10 MiB. Style codes are `fineline`, `lettering`, `mini` and `oldschool`. Both alt texts are required. Lower `--sort` values appear first within a style. Reuse the same file and style to retry an interrupted upload or update its alt text and sorting.

The command stores the Cloudinary asset reference and public delivery URL in Atlas. `GET /api/v1/gallery` returns published images and optionally accepts `?style=fineline`. Each style uses its labeled local illustration until a published image is available. Serve `/api/v1/gallery` on the same origin as the UI outside Vite.

## Private booking reference images

With Cloudinary configured, `POST /api/v1/bookings` also accepts multipart with a `booking` JSON field and up to five `referenceImages` files. Send JPEG, PNG or WebP files up to 10 MiB each and 30 MiB total. JSON submission continues to work for text-only requests. The same idempotency key replays a request with the same booking data and image bytes.

Booking images use the Cloudinary authenticated delivery type. Admin views deliver them through `/api/v1/admin/bookings/:reference/reference-images/:id` after checking the session and the booking attachment. A MongoDB journal allows expired uploads to be cleaned up after an interruption or an uncertain booking write.
