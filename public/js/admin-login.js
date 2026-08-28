(function(){
  function enterAdminPage(){
    document.body.classList.add('admin-page');
    const publicView = document.getElementById('public-view');
    const adminView = document.getElementById('admin-view');
    if (publicView) publicView.style.display = 'none';
    if (adminView) adminView.style.display = 'none';
    window.switchToPublic = function(){ window.location.href = './'; };
    if (typeof isAdminLoggedIn === 'function' && isAdminLoggedIn()) {
      switchToAdmin();
    } else if (typeof openAuth === 'function') {
      openAuth();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', enterAdminPage);
  else enterAdminPage();
})();
