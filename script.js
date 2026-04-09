// DOM 加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    // 移动端菜单切换
    const menuToggle = document.querySelector('.menu-toggle');
    const navLinks = document.querySelector('.nav-links');

    if (menuToggle && navLinks) {
        menuToggle.addEventListener('click', function() {
            navLinks.classList.toggle('active');
            menuToggle.innerHTML = navLinks.classList.contains('active')
                ? '<i class="fas fa-times"></i>'
                : '<i class="fas fa-bars"></i>';
        });

        // 点击菜单项后关闭菜单（移动端）
        document.querySelectorAll('.nav-links a').forEach(link => {
            link.addEventListener('click', function() {
                if (window.innerWidth <= 768) {
                    navLinks.classList.remove('active');
                    menuToggle.innerHTML = '<i class="fas fa-bars"></i>';
                }
            });
        });
    }

    // 导航栏滚动效果
    const navbar = document.querySelector('.navbar');
    let lastScrollTop = 0;

    window.addEventListener('scroll', function() {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;

        if (scrollTop > 100) {
            navbar.style.backgroundColor = 'rgba(10, 10, 15, 0.95)';
            navbar.style.backdropFilter = 'blur(10px)';

            // 滚动方向检测
            if (scrollTop > lastScrollTop) {
                // 向下滚动
                navbar.style.transform = 'translateY(-100%)';
            } else {
                // 向上滚动
                navbar.style.transform = 'translateY(0)';
            }
        } else {
            navbar.style.backgroundColor = 'rgba(10, 10, 15, 0.9)';
            navbar.style.transform = 'translateY(0)';
        }

        lastScrollTop = scrollTop;
    });

    // 滚动动画
    const observerOptions = {
        threshold: 0.1,
        rootMargin: '0px 0px -50px 0px'
    };

    const observer = new IntersectionObserver(function(entries) {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('animate');
            }
        });
    }, observerOptions);

    // 观察需要动画的元素
    document.querySelectorAll('.timeline-item, .contact-item, .skill-tag, .qr-card').forEach(el => {
        observer.observe(el);
    });

    // 平滑滚动锚链接
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function(e) {
            e.preventDefault();

            const targetId = this.getAttribute('href');
            if (targetId === '#') return;

            const targetElement = document.querySelector(targetId);
            if (targetElement) {
                const navbarHeight = navbar.offsetHeight;
                const targetPosition = targetElement.getBoundingClientRect().top + window.pageYOffset - navbarHeight;

                window.scrollTo({
                    top: targetPosition,
                    behavior: 'smooth'
                });
            }
        });
    });

    // 添加键盘导航支持
    document.addEventListener('keydown', function(e) {
        // ESC键关闭菜单
        if (e.key === 'Escape' && navLinks && navLinks.classList.contains('active')) {
            navLinks.classList.remove('active');
            if (menuToggle) {
                menuToggle.innerHTML = '<i class="fas fa-bars"></i>';
            }
        }
    });

    // 窗口大小变化时重置菜单
    window.addEventListener('resize', function() {
        if (window.innerWidth > 768 && navLinks && navLinks.classList.contains('active')) {
            navLinks.classList.remove('active');
            if (menuToggle) {
                menuToggle.innerHTML = '<i class="fas fa-bars"></i>';
            }
        }
    });

    // 添加立方体交互
    const cube = document.querySelector('.cube');
    if (cube) {
        let mouseX = 0;
        let mouseY = 0;
        let cubeX = 25;
        let cubeY = 45;

        document.addEventListener('mousemove', function(e) {
            mouseX = (e.clientX / window.innerWidth) * 360;
            mouseY = (e.clientY / window.innerHeight) * 360;
        });

        function updateCubeRotation() {
            // 平滑插值
            cubeX += (mouseY * 0.1 - cubeX) * 0.05;
            cubeY += (mouseX * 0.1 - cubeY) * 0.05;

            cube.style.transform = `rotateX(${cubeX}deg) rotateY(${cubeY}deg)`;
            requestAnimationFrame(updateCubeRotation);
        }

        updateCubeRotation();
    }

    // 控制台欢迎信息
    console.log('%c👷 结构工程师个人主页', 'color: #00d9ff; font-size: 18px; font-weight: bold;');
    console.log('%c欢迎访问我的个人主页！', 'color: #b0b0c0; font-size: 14px;');
    console.log('%c设计理念: 安全 · 创新 · 精准 · 可靠', 'color: #00d9ff; font-size: 12px;');
});