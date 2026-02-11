/* ==========================
   ADMIN SPA ROUTER
========================== */

const validAdminPages = [
  'dashboard',
  'users',
  'simpanan-pokok',
  'simpanan-wajib',
  'simpanan-berjangka'
];
let userModal;
let userImportModal;
let currentPage = 1;
let limit = 10;
let currentSearch = '';
let deleteUserId = null;


$(function () {

  /* ==========================
    LOAD LAYOUT (ONCE)
  ========================== */
  $('#sidebarContainer').load('/admin/partials/sidebar.html', function () {
    setActiveMenu();
    initTooltip();
  });

  $('#topbarContainer').load('/admin/partials/topbar.html', function () {
    loadLoggedUser();
  });


  /* ==========================
    LOAD PAGE FIRST TIME
  ========================== */
  loadPage(getPageFromUrl());

  /* ==========================
    SIDEBAR MENU CLICK (SPA)
  ========================== */
  $(document).on('click', '#sidebarContainer .menu-item', function (e) {
    e.preventDefault();

    const page = $(this).data('page');
    if (!page) return;

    history.pushState(null, '', `/admin/${page}`);
    loadPage(page);
    setActiveMenu(page);
  });

  /* ==========================
    BROWSER BACK / FORWARD
  ========================== */
  window.onpopstate = function () {
    const page = getPageFromUrl();
    loadPage(page);
    setActiveMenu(page);
  };

  /* ==========================
    TOGGLE SIDEBAR
  ========================== */
  $(document).on('click', '#toggleSidebar', function () {
    $('#sidebar').toggleClass('collapsed');
    initTooltip();
  });

  /* ==========================
    LOGOUT
  ========================== */
  $(document).on('click', '#btnLogout', function (e) {
    e.preventDefault();

    $.post('/auth/logout')
      .done(() => window.location.href = '/auth/login')
      .fail(() => showToast('Logout gagal, coba lagi.', 'danger'));
  });

  /* ==========================
    DROPDOWN SIDEBAR
  ========================== */
  $(document).on('click', '.js-dropdown-toggle', function (e) {
    e.preventDefault();

    const parent = $(this).closest('.menu-dropdown');

    $('.menu-dropdown').not(parent)
      .removeClass('open')
      .find('.submenu')
      .slideUp(200);

    parent.toggleClass('open');
    parent.find('.submenu')
      .stop(true, true)
      .slideToggle(200);
  });

  /* ==========================
    MANAGE USER
  ========================== */

  $(document).on('click', '#btnAddUser', function () {
    $('#userForm')[0].reset();
    $('#user_id').val('');
    $('#userModalTitle').text('Add User');
    userModal.show();
  });

  
  $(document).on('click', '#btnSaveUser', function (e) {
    e.preventDefault();

    const id = $('#user_id').val();

    const data = {
      name: $('#name').val().trim(),
      badge_id: $('#badge_id').val().trim(),
      role: $('#role').val()
    };

    const password = $('#password').val().trim();
    if (password) {
      data.password = password; // hanya dikirim jika diisi
    }

    if (!data.name || !data.badge_id || !data.role) {
      showToast('Field wajib tidak boleh kosong', 'warning');
      return;
    }

    const method = id ? 'PUT' : 'POST';
    const url = id ? `/users/${id}` : '/users';

    $.ajax({
      url,
      method,
      data,
      success: () => {
        userModal.hide();
        loadUsers();
        showToast(id ? 'User updated' : 'User created', 'success');
      },
      error: xhr => {
        showToast(xhr.responseJSON?.message || 'Gagal', 'danger');
      }
    });
  });



  $(document).on('click', '.btnEdit', function () {
    const id = $(this).data('id');

    $.ajax({
      url: `/users/${id}`,
      method: 'GET',
      success: function (user) {
        $('#user_id').val(user.id);
        $('#name').val(user.name);
        $('#badge_id').val(user.badge_id);
        $('#role').val(user.role);

        // password HARUS kosong
        $('#password').val('');

        $('#userModalTitle').text('Edit User');
        userModal.show();
      },
      error: function () {
        showToast('Gagal mengambil data user', 'danger');
      }
    });
  });

  const deleteToast = new bootstrap.Toast(
    document.getElementById('confirmDeleteToast'),
    { autohide: false }
  );

  $(document).on('click', '.btnDelete', function () {
    deleteUserId = $(this).data('id');
    deleteToast.show();
  });

  $('#btnCancelDelete').on('click', function () {
    deleteUserId = null;
    deleteToast.hide();
  });

  $('#btnConfirmDelete').on('click', function () {
    if (!deleteUserId) return;

    $.ajax({
      url: `/users/${deleteUserId}`,
      method: 'DELETE',
      success: () => {
        loadUsers();
        showToast('User berhasil dihapus', 'success');
      },
      error: () => {
        showToast('Gagal menghapus user', 'danger');
      },
      complete: () => {
        deleteUserId = null;
        deleteToast.hide();
      }
    });
  });



  $(document).on('input', '#searchUser', function () {
    currentPage = 1;
    loadUsers($(this).val().trim(), 1);
  });


  $(document).on('click', '#pagination .page-link', function (e) {
    e.preventDefault();
    const page = $(this).data('page');
    if (page) {
      loadUsers(currentSearch, page);
    }
  });

  $(document).on('click', '#btnImport', function () {
    $('#excelFile').val('');
    userImportModal.show();
  });
  
  $(document).on('click', '#btnUploadExcel', function () {
    const file = $('#excelFile')[0].files[0];

    if (!file) {
      showToast('Pilih file excel terlebih dahulu', 'danger');
      return;
    }

    const formData = new FormData();
    formData.append('file', file);

    $.ajax({
      url: '/users/import',
      method: 'POST',
      data: formData,
      processData: false,
      contentType: false,
      success: res => {
        userImportModal.hide();
        loadUsers();

        showToast(`Berhasil import ${res.success} user`, 'success');

        if (res.skipped.length) {
          console.warn('Skipped rows:', res.skipped);
        }
      },
      error: xhr => {
        showToast(xhr.responseJSON?.message || 'Import gagal', 'danger');
      }
    });
  });


});


/* ==========================
  HELPERS
========================== */

function showToast(message, type = 'success') {
  const toastEl = $('#appToast');

  toastEl
    .removeClass('text-bg-success text-bg-danger text-bg-warning text-bg-info')
    .addClass(`text-bg-${type}`);

  $('#toastMessage').text(message);

  const toast = new bootstrap.Toast(toastEl[0], {
    delay: 2000,      // ⏱ 2 detik
    autohide: true
  });

  toast.show();
}




function getPageFromUrl() {
  const parts = window.location.pathname.split('/');
  // /admin/dashboard → dashboard
  return parts[2] || 'dashboard';
}

function loadPage(page) {

  if (!validAdminPages.includes(page)) {
    renderNotFound();
    return;
  }

  $('#appContent').load(`/admin/pages/${page}.html`, function (res, status) {
    if (status === 'error') {
      renderNotFound();
      return;
    }

    // 🔥 INIT KHUSUS USERS PAGE
    if (page === 'users') {
      initUserPage();
      loadUsers();
    }
  });
}

function initUserPage() {
  const modalEl = document.getElementById('userModal');
  const importModal = document.getElementById('importModal');
  userModal = new bootstrap.Modal(modalEl);
  userImportModal = new bootstrap.Modal(importModal);
}

function loadLoggedUser() {
  $.get('/auth/me')
    .done(user => {
      $('#topbarUsername').text(user.name);
    })
    .fail(() => {
      $('#topbarUsername').text('Guest');
    });
}


function renderNotFound() {
  $('#appContent').html(`
    <div class="d-flex flex-column align-items-center justify-content-center" style="height:70vh">
      <h1 class="fw-bold text-danger">404</h1>
      <p class="text-muted mb-3">Halaman tidak ditemukan</p>
      <a href="/admin/dashboard" class="btn btn-primary btn-sm">
        Kembali ke Dashboard
      </a>
    </div>
  `);

  setActiveMenu(); // reset active menu
}



/* ==========================
  ACTIVE MENU
========================== */
function setActiveMenu(activePage = getPageFromUrl()) {
  $('.menu-item').removeClass('active');
  $(`.menu-item[data-page="${activePage}"]`).addClass('active');
}


/* ==========================
  TOOLTIP SIDEBAR
========================== */
function initTooltip() {
  const isCollapsed = $('#sidebar').hasClass('collapsed');

  $('.menu-item').each(function () {
    const tooltip = bootstrap.Tooltip.getInstance(this);

    if (isCollapsed) {
      if (!tooltip) {
        new bootstrap.Tooltip(this, {
          placement: 'right'
        });
      }
    } else {
      if (tooltip) {
        tooltip.dispose();
      }
    }
  });
}

/* ==========================
  LOAD USERS
========================== */
function loadUsers(search = currentSearch, page = currentPage) {
  currentSearch = search;
  currentPage = page;

  $.ajax({
    url: '/users',
    method: 'GET',
    data: {
      search: currentSearch,
      page: currentPage,
      limit
    },
    success: function (res) {
      const users = res.data;
      const pagination = res.pagination;

      let html = '';

      if (!users.length) {
        html = `
          <tr>
            <td colspan="5" class="text-center text-muted py-4">
              Data user tidak ditemukan
            </td>
          </tr>
        `;
      } else {
        const startNo = (pagination.page - 1) * pagination.limit;

        users.forEach((user, index) => {
          html += `
            <tr>
              <td>${startNo + index + 1}</td>
              <td>${user.name}</td>
              <td>${user.badge_id}</td>
              <td>
                <span class="badge ${user.role === 'admin' ? 'bg-danger' : 'bg-success'}">
                  ${user.role}
                </span>
              </td>
              <td class="text-center">
                <button class="btn btn-sm btn-warning btnEdit" data-id="${user.id}">
                  <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-sm btn-danger btnDelete" data-id="${user.id}">
                  <i class="bi bi-trash"></i>
                </button>
              </td>
            </tr>
          `;
        });
      }

      $('#usersTable tbody').html(html);
      renderPagination(pagination);
    }
  });
}



function renderPagination(p) {
  let html = '';

  $('#paginationInfo').text(
    `Page ${p.page} of ${p.totalPages} • Total ${p.total} users`
  );

  // Prev
  html += `
    <li class="page-item ${p.page === 1 ? 'disabled' : ''}">
      <a class="page-link" href="#" data-page="${p.page - 1}">Prev</a>
    </li>
  `;

  for (let i = 1; i <= p.totalPages; i++) {
    html += `
      <li class="page-item ${i === p.page ? 'active' : ''}">
        <a class="page-link" href="#" data-page="${i}">${i}</a>
      </li>
    `;
  }

  // Next
  html += `
    <li class="page-item ${p.page === p.totalPages ? 'disabled' : ''}">
      <a class="page-link" href="#" data-page="${p.page + 1}">Next</a>
    </li>
  `;

  $('#pagination').html(html);
}



