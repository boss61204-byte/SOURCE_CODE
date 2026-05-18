// Mobile menu interaction
const mobileMenuBtn = document.getElementById('mobileMenuBtn');
const mobileMenu = document.getElementById('mobileMenu');

if (mobileMenuBtn && mobileMenu) {
    mobileMenuBtn.addEventListener('click', function() {
        mobileMenu.classList.toggle('show');
        const icon = mobileMenuBtn.querySelector('i');
        if (icon) {
            icon.classList.toggle('fa-bars');
            icon.classList.toggle('fa-times');
        }
    });
}

// close menu when clicking outside it
document.addEventListener('click', function(event) {
    if (!mobileMenu || !mobileMenuBtn) return;

    const clickInside = mobileMenu.contains(event.target) || mobileMenuBtn.contains(event.target);
    if (!clickInside && mobileMenu.classList.contains('show')) {
        mobileMenu.classList.remove('show');
        const icon = mobileMenuBtn.querySelector('i');
        if (icon) {
            icon.classList.remove('fa-times');
            icon.classList.add('fa-bars');
        }
    }
});



