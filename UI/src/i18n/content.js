export const navItems = ['home', 'about', 'styles', 'reviews', 'appointment'];
export const styleIds = ['fineline', 'lettering', 'mini', 'oldschool'];

const styleNames = {
  fineline: 'Fineline',
  lettering: 'Lettering',
  mini: 'Mini',
  oldschool: 'Old School',
};

export const copy = {
  vi: {
    nav: { home: 'Trang chủ', about: 'Giới thiệu', styles: 'Phong cách', reviews: 'Đánh giá', appointment: 'Đặt lịch' },
    labels: {
      primaryNav: 'Điều hướng chính', footerNav: 'Điều hướng cuối trang', brandHome: 'KIM TATTOO STUDIO — Trang chủ',
      switchLanguage: 'Chuyển sang tiếng Anh', switchTheme: { light: 'Chuyển sang giao diện sáng', dark: 'Chuyển sang giao diện tối' },
      light: 'Sáng', dark: 'Tối', open: 'Mở menu', closeMenu: 'Đóng menu',
      skip: 'Chuyển đến nội dung chính', closeDialog: 'Đóng biểu mẫu', policyNav: 'Chính sách',
    },
    hero: { first: 'Câu chuyện của bạn,', second: 'khắc bằng mực', explore: 'Khám phá phong cách', book: 'Đặt lịch xăm' },
    about: {
      label: 'Về studio', first: 'Chào bạn, chúng tôi là', second: 'KIM Tattoo Studio',
      intro: 'Một hình xăm có thể bắt đầu từ một nét phác, một câu chữ hoặc một kỷ niệm bạn muốn giữ lại.',
      body: 'KIM Tattoo Studio giới thiệu bốn phong cách xăm, từ nét Fineline mảnh và Lettering giàu cá tính đến hình Mini nhỏ gọn và Old School đậm nét. Hãy xem qua từng phong cách để tìm chất liệu cho ý tưởng của bạn.',
      alt: 'Chân dung minh họa một nghệ sĩ xăm trong studio',
    },
    gallery: {
      first: 'Khám phá', second: 'phong cách xăm',
      examples: {
        fineline: ['Nét mảnh, chi tiết tinh tế', 'Hình xăm nhánh lá bằng nét mảnh trên cẳng tay'],
        lettering: ['Dấu ấn của câu chữ', 'Một từ viết tay được xăm trên cẳng tay'],
        mini: ['Hình nhỏ, ý nghĩa riêng', 'Hình xăm trăng lưỡi liềm và ngôi sao nhỏ trên cổ tay'],
        oldschool: ['Viền đậm, màu cổ điển', 'Hình xăm hoa hồng đỏ viền đen trên cánh tay'],
      },
    },
    reviews: { first: 'Trải nghiệm', second: 'của khách hàng', empty: 'Chưa có đánh giá đã xác minh để hiển thị.' },
    appointment: {
      first: 'Bạn đã có', second: 'ý tưởng xăm?',
      body: 'Chia sẻ phong cách bạn thích và ý tưởng bạn đang ấp ủ qua biểu mẫu thử nghiệm.',
      button: 'Mở biểu mẫu đặt lịch', contact: 'Liên hệ studio', pending: 'Thông tin liên hệ và giờ mở cửa đang chờ studio xác nhận.',
    },
    form: {
      title: 'Biểu mẫu đặt lịch thử', intro: 'Bạn có thể điền thử biểu mẫu. Dữ liệu sẽ ở lại trong trang này.',
      name: 'Họ và tên', email: 'Email', style: 'Phong cách xăm', select: 'Chọn phong cách',
      idea: 'Ý tưởng hình xăm', date: 'Ngày mong muốn', submit: 'Kiểm tra biểu mẫu',
      required: 'Vui lòng điền thông tin này.', invalidEmail: 'Vui lòng nhập địa chỉ email hợp lệ.',
      invalidStyle: 'Vui lòng chọn một phong cách xăm.', invalidDate: 'Vui lòng nhập ngày hợp lệ.',
      success: 'Biểu mẫu thử đã được kiểm tra. Thông tin của bạn chưa được gửi và chưa có lịch hẹn nào được xác nhận.',
    },
    footer: { description: 'Fineline · Lettering · Mini · Old School', explore: 'Khám phá', contact: 'Liên hệ & giờ mở cửa', legal: 'Pháp lý' },
    demoImage: 'Ảnh minh họa',
    policies: {
      draft: 'Bản dự thảo chờ studio phê duyệt trước khi công bố.',
      back: 'Về trang chủ',
      privacy: {
        title: 'Chính sách quyền riêng tư',
        sections: [
          ['Tùy chọn trên trình duyệt', 'Trang lưu lựa chọn ngôn ngữ và giao diện của bạn trong bộ nhớ cục bộ (localStorage) của trình duyệt. Bạn có thể xóa hai lựa chọn này bằng cách xóa dữ liệu của trang trong phần cài đặt trình duyệt.'],
          ['Biểu mẫu thử', 'Thông tin bạn nhập chỉ được giữ tạm thời trong bộ nhớ của trang. Việc gửi biểu mẫu chỉ kiểm tra các trường trên thiết bị của bạn. Trang không gửi dữ liệu đi hoặc lưu dữ liệu cá nhân vào bộ nhớ trình duyệt. Khi tải lại hoặc rời trang, dữ liệu sẽ mất.'],
          ['Theo dõi và liên hệ', 'Trang này không sử dụng công cụ phân tích, quảng cáo, pixel theo dõi hay tiện ích bên thứ ba. Đầu mối liên hệ về quyền riêng tư đang chờ studio xác nhận.'],
        ],
      },
      terms: {
        title: 'Điều khoản sử dụng',
        sections: [
          ['Mục đích của trang', 'Trang giới thiệu KIM Tattoo Studio và các phong cách xăm. Những hình ảnh có chú thích minh họa dùng để trình bày bố cục của bản thử.'],
          ['Lịch hẹn', 'Biểu mẫu chỉ kiểm tra thông tin nhập trên thiết bị của bạn. Lịch hẹn được xác nhận khi bạn nhận được xác nhận trực tiếp từ studio.'],
          ['Sử dụng nội dung', 'Chính sách sử dụng nội dung và thông tin về quyền đối với hình ảnh đang chờ studio xác nhận.'],
        ],
      },
    },
  },
  en: {
    nav: { home: 'Home', about: 'About', styles: 'Styles', reviews: 'Reviews', appointment: 'Appointment' },
    labels: {
      primaryNav: 'Main navigation', footerNav: 'Footer navigation', brandHome: 'KIM TATTOO STUDIO — Home',
      switchLanguage: 'Switch to Vietnamese', switchTheme: { light: 'Switch to light mode', dark: 'Switch to dark mode' },
      light: 'Light', dark: 'Dark', open: 'Open menu', closeMenu: 'Close menu',
      skip: 'Skip to main content', closeDialog: 'Close form', policyNav: 'Policies',
    },
    hero: { first: 'Your story,', second: 'written in ink', explore: 'Explore Styles', book: 'Book an Appointment' },
    about: {
      label: 'About the studio', first: 'Welcome to', second: 'KIM Tattoo Studio',
      intro: 'A tattoo can start with a sketch, a few words, or a memory you want to keep.',
      body: 'KIM Tattoo Studio introduces four approaches to tattooing, from delicate Fineline and expressive Lettering to small-scale Mini and bold Old School. Explore each style for ideas for your own piece.',
      alt: 'Illustrative portrait of a tattoo artist in a studio',
    },
    gallery: {
      first: 'Explore our', second: 'tattoo styles',
      examples: {
        fineline: ['Delicate lines, subtle detail', 'Fine-line botanical sprig tattoo on a forearm'],
        lettering: ['Words with a personal meaning', 'Handwritten word tattooed on a forearm'],
        mini: ['Small designs with personal meaning', 'Tiny crescent moon and star tattoo on a wrist'],
        oldschool: ['Bold outlines, classic color', 'Red rose tattoo with bold black outlines on an upper arm'],
      },
    },
    reviews: { first: 'Client', second: 'experiences', empty: 'There are no verified reviews to display yet.' },
    appointment: {
      first: 'Have a tattoo', second: 'in mind?',
      body: 'Use the demo form to tell us about your idea and the style you’re drawn to.',
      button: 'Open appointment form', contact: 'Studio contact', pending: 'Contact details and opening hours are pending studio confirmation.',
    },
    form: {
      title: 'Demo appointment form', intro: 'Try the form here. Your details stay on this page.',
      name: 'Full name', email: 'Email', style: 'Tattoo style', select: 'Choose a style',
      idea: 'Tattoo idea', date: 'Preferred date', submit: 'Validate form',
      required: 'Please fill in this field.', invalidEmail: 'Please enter a valid email address.',
      invalidStyle: 'Please choose a tattoo style.', invalidDate: 'Please enter a valid date.',
      success: 'Demo form validated. Your details were not sent and no appointment was confirmed.',
    },
    footer: { description: 'Fineline · Lettering · Mini · Old School', explore: 'Explore', contact: 'Contact & hours', legal: 'Legal' },
    demoImage: 'Demo image',
    policies: {
      draft: 'Draft pending studio approval before publication.',
      back: 'Back to home',
      privacy: {
        title: 'Privacy Policy',
        sections: [
          ['Browser preferences', 'This site saves your language and theme choices in your browser’s local storage (localStorage). Clear the site’s data in your browser settings to reset these choices.'],
          ['Demo form', 'The page holds what you type temporarily in memory. Submitting the form only checks the fields on your device. The site does not send these details or save them to browser storage. Reloading or leaving the page clears the form.'],
          ['Tracking and contact', 'This site uses no analytics, advertising, tracking pixels, or third-party widgets. A privacy contact is pending studio confirmation.'],
        ],
      },
      terms: {
        title: 'Terms of Use',
        sections: [
          ['Purpose of this site', 'This site introduces KIM Tattoo Studio and its tattoo styles. Images labeled as demo images illustrate the preview layout.'],
          ['Appointments', 'The demo form only checks your input on your device. An appointment is confirmed once you receive confirmation directly from the studio.'],
          ['Content use', 'The studio’s content-use policy and image rights information are pending confirmation.'],
        ],
      },
    },
  },
};

export { styleNames };
