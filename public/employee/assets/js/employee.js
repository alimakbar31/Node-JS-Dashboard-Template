$(function () {
  // load bottom nav
  $('#bottomNav').load('/employee/partials/employee-menu.html', function () {
    setActiveBottomNav();
  });

  // load default content (dashboard)
  loadEmployeePage(window.location.pathname.split('/').pop() || 'dashboard');

  // bottom nav click (SPA)
  $(document).on('click', '.bottom-nav a', function (e) {
    e.preventDefault();
    const href = $(this).attr('href'); // /employee/dashboard
    const page = href.split('/').pop();

    // update active menu
    $('.bottom-nav a').removeClass('active');
    $(this).addClass('active');

    // push state
    window.history.pushState({ page }, '', href);

    // load page content
    loadEmployeePage(page);
  });

  // handle back/forward
  window.onpopstate = function (event) {
    const page = event.state?.page || 'dashboard';
    setActiveBottomNav(page);
    loadEmployeePage(page);
  };

  // logout
  $(document).on('click', '#btnLogout', function (e) {
    e.preventDefault();
    $.post('/auth/logout', function () {
      window.location.href = '/auth/login';
    }).fail(function () {
      alert('Logout gagal, coba lagi.');
    });
  });
});

// ==========================
// Load content SPA
// ==========================
function loadEmployeePage(page) {
  const pageName = page || 'dashboard';

  // ubah header sesuai page
  let headerText = '';
  switch (pageName) {
    case 'dashboard':
      headerText = 'Halo, Budi 👋';
      break;
    case 'tasks':
      headerText = 'Tasks';
      break;
    case 'profile':
      headerText = 'Profile';
      break;
    default:
      headerText = '';
  }

  $('.mobile-header').html(`<h6 class="mb-0">${headerText}</h6>`);

  // load konten ke main content
  $('.mobile-content').load(`/employee/pages/${pageName}.html`);
}

// ==========================
// Set active bottom nav
// ==========================
function setActiveBottomNav(currentPage = null) {
  const page = currentPage || window.location.pathname.split('/').pop() || 'dashboard';

  $('.bottom-nav a').each(function () {
    if ($(this).attr('href').split('/').pop() === page) {
      $('.bottom-nav a').removeClass('active');
      $(this).addClass('active');
      return false;
    }
  });
}
