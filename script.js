// 粒子背景系统
// 粒子行为模式
const ParticleModes = {
    NORMAL: 'normal',      // 默认随机运动
    FOLLOW: 'follow',      // 跟随鼠标/触摸
    ORBIT: 'orbit',        // 环绕鼠标/触摸
    PULSE: 'pulse',        // 脉动聚集
    DISPERSE: 'disperse',  // 分散运动
    ATTRACT: 'attract'     // 吸引到鼠标/触摸
};

class ParticleSystem {
    constructor(canvasId, options = {}) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) return;

        this.ctx = this.canvas.getContext('2d');
        this.particles = [];
        this.mouse = { x: null, y: null };
        this.touchPoint = { x: null, y: null, radius: 0, alpha: 0 };
        this.animationId = null;
        this.isVisible = true;
        this.isPaused = false;
        this.mode = ParticleModes.PULSE; // 默认脉动模式
        this.modeConfig = {
            followStrength: 0.02,
            orbitRadius: 50,
            pulseSpeed: 0.05,
            disperseStrength: 0.1,
            attractStrength: 0.015
        };

        // 自定义选项
        this.options = {
            density: options.density || 15000, // 粒子密度（越小粒子越多）
            color: options.color || '0, 217, 255', // 粒子颜色
            maxSpeed: options.maxSpeed || 1,
            connectionDistance: options.connectionDistance || 120,
            mouseConnectionDistance: options.mouseConnectionDistance || 150,
            ...options
        };

        // 将实例附加到canvas元素以便外部访问
        this.canvas.particleSystem = this;

        this.init();
    }

    init() {
        this.resize();
        this.createParticles();
        this.bindEvents();
        this.setupIntersectionObserver();
        this.animate();
    }

    setupIntersectionObserver() {
        // 使用 IntersectionObserver 检测 canvas 是否可见
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                this.isVisible = entry.isIntersecting;
                // 当可见且动画未在运行时，重新启动动画
                if (this.isVisible && !this.animationId) {
                    this.animate();
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '50px'
        });

        observer.observe(this.canvas);
    }

    pause() {
        this.isPaused = true;
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    start() {
        this.isPaused = false;
        if (!this.animationId) {
            this.animate();
        }
    }

    resize() {
        const parent = this.canvas.parentElement;
        this.canvas.width = parent.offsetWidth;
        this.canvas.height = parent.offsetHeight;
    }

    createParticles() {
        const particleCount = Math.floor((this.canvas.width * this.canvas.height) / this.options.density);
        this.particles = [];

        for (let i = 0; i < particleCount; i++) {
            this.particles.push({
                x: Math.random() * this.canvas.width,
                y: Math.random() * this.canvas.height,
                vx: (Math.random() - 0.5) * 0.5,
                vy: (Math.random() - 0.5) * 0.5,
                radius: Math.random() * 2 + 1
            });
        }
    }

    bindEvents() {
        window.addEventListener('resize', () => {
            this.resize();
            this.createParticles();
        });

        this.canvas.addEventListener('mousemove', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            this.mouse.x = e.clientX - rect.left;
            this.mouse.y = e.clientY - rect.top;
        });

        this.canvas.addEventListener('mouseleave', () => {
            this.mouse.x = null;
            this.mouse.y = null;
        });

        // 触摸事件支持
        const handleTouch = (e) => {
            e.preventDefault();
            const rect = this.canvas.getBoundingClientRect();

            if (e.touches.length > 0) {
                // 计算所有触点的平均位置
                let totalX = 0, totalY = 0;
                for (let i = 0; i < e.touches.length; i++) {
                    totalX += e.touches[i].clientX - rect.left;
                    totalY += e.touches[i].clientY - rect.top;
                }
                const avgX = totalX / e.touches.length;
                const avgY = totalY / e.touches.length;

                this.mouse.x = avgX;
                this.mouse.y = avgY;

                // 更新触摸反馈位置（使用第一个触点）
                const firstTouchX = e.touches[0].clientX - rect.left;
                const firstTouchY = e.touches[0].clientY - rect.top;
                this.touchPoint.x = firstTouchX;
                this.touchPoint.y = firstTouchY;

                // 如果是touchstart（不是touchmove），触发涟漪
                if (e.type === 'touchstart') {
                    this.touchPoint.radius = 10;
                    this.touchPoint.alpha = 0.8;
                }
            }
        };

        this.canvas.addEventListener('touchstart', handleTouch);
        this.canvas.addEventListener('touchmove', handleTouch);

        this.canvas.addEventListener('touchend', (e) => {
            e.preventDefault();
            // 如果所有触点都离开，清空鼠标位置
            if (e.touches.length === 0) {
                this.mouse.x = null;
                this.mouse.y = null;
            } else {
                // 还有触点存在，重新计算位置
                handleTouch(e);
            }
        });

        // 点击添加粒子
        this.canvas.addEventListener('click', (e) => {
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;

            // 在点击位置创建新粒子
            this.createParticleAt(x, y);
        });

        // 双击切换粒子行为模式
        this.canvas.addEventListener('dblclick', (e) => {
            e.preventDefault();
            this.cycleParticleMode();
        });
    }

    drawParticle(particle) {
        this.ctx.beginPath();
        this.ctx.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2);

        // 闪烁效果
        let alpha = 0.6;
        let color = this.options.color;

        if (particle.flash && particle.flash > 0) {
            // 闪烁时使用亮黄色
            color = '255, 255, 100';
            alpha = 0.8;
        }

        this.ctx.fillStyle = `rgba(${color}, ${alpha})`;
        this.ctx.fill();
    }

    drawConnection(p1, p2, distance) {
        const opacity = 1 - distance / this.options.connectionDistance;
        this.ctx.beginPath();
        this.ctx.moveTo(p1.x, p1.y);
        this.ctx.lineTo(p2.x, p2.y);
        this.ctx.strokeStyle = `rgba(${this.options.color}, ${opacity * 0.3})`;
        this.ctx.lineWidth = 1;
        this.ctx.stroke();
    }

    drawTouchFeedback() {
        if (this.touchPoint.x !== null && this.touchPoint.y !== null && this.touchPoint.alpha > 0) {
            this.ctx.beginPath();
            this.ctx.arc(this.touchPoint.x, this.touchPoint.y, this.touchPoint.radius, 0, Math.PI * 2);
            this.ctx.strokeStyle = `rgba(0, 217, 255, ${this.touchPoint.alpha})`;
            this.ctx.lineWidth = 2;
            this.ctx.stroke();

            // 更新涟漪动画
            this.touchPoint.radius += 2;
            this.touchPoint.alpha -= 0.05;

            // 重置或清除
            if (this.touchPoint.alpha <= 0) {
                this.touchPoint.x = null;
                this.touchPoint.y = null;
                this.touchPoint.radius = 0;
                this.touchPoint.alpha = 0;
            }
        }
    }

    updateParticleBehavior(particle) {
        if (this.mouse.x === null || this.mouse.y === null) return;

        const dx = this.mouse.x - particle.x;
        const dy = this.mouse.y - particle.y;
        const distance = Math.sqrt(dx * dx + dy * dy);

        switch (this.mode) {
            case ParticleModes.FOLLOW:
                // 跟随鼠标/触摸
                if (distance < 150) {
                    const strength = this.modeConfig.followStrength;
                    particle.vx += (dx / distance) * strength;
                    particle.vy += (dy / distance) * strength;
                }
                break;

            case ParticleModes.ORBIT:
                // 环绕鼠标/触摸
                const targetRadius = this.modeConfig.orbitRadius;
                const angle = Math.atan2(dy, dx);
                const targetX = this.mouse.x + Math.cos(angle) * targetRadius;
                const targetY = this.mouse.y + Math.sin(angle) * targetRadius;

                const orbitDx = targetX - particle.x;
                const orbitDy = targetY - particle.y;
                const orbitDist = Math.sqrt(orbitDx * orbitDx + orbitDy * orbitDy);

                if (orbitDist > 5) {
                    particle.vx += (orbitDx / orbitDist) * 0.05;
                    particle.vy += (orbitDy / orbitDist) * 0.05;
                }
                break;

            case ParticleModes.PULSE:
                // 脉动聚集
                const pulseStrength = Math.sin(Date.now() * this.modeConfig.pulseSpeed) * 0.02;
                if (distance < 200) {
                    particle.vx += (dx / distance) * pulseStrength;
                    particle.vy += (dy / distance) * pulseStrength;
                }
                break;

            case ParticleModes.DISPERSE:
                // 分散运动（远离鼠标）
                if (distance < 100) {
                    const disperseStrength = this.modeConfig.disperseStrength;
                    particle.vx -= (dx / distance) * disperseStrength;
                    particle.vy -= (dy / distance) * disperseStrength;
                }
                break;

            case ParticleModes.ATTRACT:
                // 吸引到鼠标
                if (distance < 300) {
                    const attractStrength = this.modeConfig.attractStrength;
                    particle.vx += (dx / distance) * attractStrength;
                    particle.vy += (dy / distance) * attractStrength;
                }
                break;

            case ParticleModes.NORMAL:
            default:
                // 默认行为：原有鼠标交互
                if (distance < 100) {
                    const force = (100 - distance) / 100;
                    particle.vx += (dx / distance) * force * 0.02;
                    particle.vy += (dy / distance) * force * 0.02;
                }
                break;
        }
    }

    createParticleAt(x, y) {
        // 在指定位置创建新粒子
        const newParticle = {
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 0.5,
            vy: (Math.random() - 0.5) * 0.5,
            radius: Math.random() * 2 + 1,
            flash: 0
        };
        this.particles.push(newParticle);

        // 限制最大粒子数量（性能考虑）
        const maxParticles = Math.floor((this.canvas.width * this.canvas.height) / (this.options.density / 3));
        if (this.particles.length > maxParticles) {
            this.particles.shift(); // 移除最旧的粒子
        }
    }

    cycleParticleMode() {
        const modes = Object.values(ParticleModes);
        const currentIndex = modes.indexOf(this.mode);
        const nextIndex = (currentIndex + 1) % modes.length;
        this.mode = modes[nextIndex];

        // 视觉反馈：改变粒子颜色短暂时间
        this.particles.forEach(particle => {
            particle.flash = 10; // 闪烁计数器
        });

        // 控制台提示
        console.log(`粒子模式切换为: ${this.mode}`);
    }

    triggerVisualFeedback() {
        // 视觉反馈：改变粒子颜色短暂时间
        this.particles.forEach(particle => {
            particle.flash = 10; // 闪烁计数器
        });
    }

    animate() {
        // 如果不可见或已暂停，停止动画循环
        if (!this.isVisible || this.isPaused) {
            this.animationId = null;
            return;
        }

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        // 更新和绘制粒子
        this.particles.forEach(particle => {
            // 应用当前行为模式
            if (this.mouse.x !== null && this.mouse.y !== null) {
                this.updateParticleBehavior(particle);
            }

            // 更新位置
            particle.x += particle.vx;
            particle.y += particle.vy;

            // 边界检测
            if (particle.x < 0 || particle.x > this.canvas.width) particle.vx *= -1;
            if (particle.y < 0 || particle.y > this.canvas.height) particle.vy *= -1;

            // 限制速度
            const maxSpeed = this.options.maxSpeed;
            const speed = Math.sqrt(particle.vx * particle.vx + particle.vy * particle.vy);
            if (speed > maxSpeed) {
                particle.vx = (particle.vx / speed) * maxSpeed;
                particle.vy = (particle.vy / speed) * maxSpeed;
            }

            // 更新闪烁效果
            if (particle.flash && particle.flash > 0) {
                particle.flash--;
            }

            this.drawParticle(particle);
        });

        // 绘制连线
        for (let i = 0; i < this.particles.length; i++) {
            for (let j = i + 1; j < this.particles.length; j++) {
                const dx = this.particles[i].x - this.particles[j].x;
                const dy = this.particles[i].y - this.particles[j].y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < this.options.connectionDistance) {
                    this.drawConnection(this.particles[i], this.particles[j], distance);
                }
            }

            // 与鼠标连线
            if (this.mouse.x !== null && this.mouse.y !== null) {
                const dx = this.particles[i].x - this.mouse.x;
                const dy = this.particles[i].y - this.mouse.y;
                const distance = Math.sqrt(dx * dx + dy * dy);

                if (distance < this.options.mouseConnectionDistance) {
                    const opacity = 1 - distance / this.options.mouseConnectionDistance;
                    this.ctx.beginPath();
                    this.ctx.moveTo(this.particles[i].x, this.particles[i].y);
                    this.ctx.lineTo(this.mouse.x, this.mouse.y);
                    this.ctx.strokeStyle = `rgba(${this.options.color}, ${opacity * 0.5})`;
                    this.ctx.lineWidth = 1.5;
                    this.ctx.stroke();
                }
            }
        }

        // 绘制触摸反馈
        this.drawTouchFeedback();

        this.animationId = requestAnimationFrame(() => this.animate());
    }
}

// 3D立方体交互控制器
class CubeController {
    constructor(cubeElement) {
        this.cube = cubeElement;
        this.isDragging = false;
        this.previousMouseX = 0;
        this.previousMouseY = 0;
        this.rotationX = 25; // 初始CSS旋转角度
        this.rotationY = 45;
        this.velocityX = 0;
        this.velocityY = 0;
        this.deceleration = 0.95;
        this.animationId = null;
        this.isPaused = false;

        this.init();
    }

    init() {
        this.bindEvents();
        this.animate();
    }

    bindEvents() {
        // 鼠标事件
        this.cube.addEventListener('mousedown', this.onMouseDown.bind(this));
        document.addEventListener('mousemove', this.onMouseMove.bind(this));
        document.addEventListener('mouseup', this.onMouseUp.bind(this));

        // 触摸事件
        this.cube.addEventListener('touchstart', this.onTouchStart.bind(this));
        document.addEventListener('touchmove', this.onTouchMove.bind(this));
        document.addEventListener('touchend', this.onTouchEnd.bind(this));

        // 双击暂停/恢复
        this.cube.addEventListener('dblclick', this.onDoubleClick.bind(this));

        // 防止上下文菜单
        this.cube.addEventListener('contextmenu', (e) => e.preventDefault());
    }

    onMouseDown(e) {
        e.preventDefault();
        this.startDrag(e.clientX, e.clientY);
    }

    onMouseMove(e) {
        if (!this.isDragging) return;
        e.preventDefault();
        this.drag(e.clientX, e.clientY);
    }

    onMouseUp(e) {
        if (!this.isDragging) return;
        e.preventDefault();
        this.endDrag();
    }

    onTouchStart(e) {
        if (e.touches.length === 1) {
            e.preventDefault();
            this.startDrag(e.touches[0].clientX, e.touches[0].clientY);
        }
    }

    onTouchMove(e) {
        if (!this.isDragging || e.touches.length !== 1) return;
        e.preventDefault();
        this.drag(e.touches[0].clientX, e.touches[0].clientY);
    }

    onTouchEnd(e) {
        if (!this.isDragging) return;
        e.preventDefault();
        this.endDrag();
    }

    onDoubleClick(e) {
        e.preventDefault();
        this.togglePause();
    }

    startDrag(clientX, clientY) {
        this.isDragging = true;
        this.previousMouseX = clientX;
        this.previousMouseY = clientY;
        this.velocityX = 0;
        this.velocityY = 0;

        // 暂停CSS动画，启用拖拽样式
        this.cube.classList.add('dragging', 'paused');
        this.isPaused = true;
    }

    drag(clientX, clientY) {
        if (!this.isDragging) return;

        const deltaX = clientX - this.previousMouseX;
        const deltaY = clientY - this.previousMouseY;

        // 更新旋转角度（灵敏度调整）
        this.rotationY += deltaX * 0.5;
        this.rotationX -= deltaY * 0.5;

        // 限制X轴旋转角度（避免过度翻转）
        this.rotationX = Math.max(-90, Math.min(90, this.rotationX));

        // 更新速度（用于惯性）
        this.velocityX = deltaX * 0.2;
        this.velocityY = deltaY * 0.2;

        // 更新显示
        this.updateTransform();

        this.previousMouseX = clientX;
        this.previousMouseY = clientY;
    }

    endDrag() {
        this.isDragging = false;
        this.cube.classList.remove('dragging');

        // 如果速度足够大，启动惯性动画
        if (Math.abs(this.velocityX) > 0.1 || Math.abs(this.velocityY) > 0.1) {
            this.startInertia();
        } else {
            // 否则保持暂停状态
            this.cube.classList.add('paused');
        }
    }

    startInertia() {
        const animateInertia = () => {
            // 应用速度
            this.rotationY += this.velocityX;
            this.rotationX += this.velocityY;

            // 限制X轴旋转
            this.rotationX = Math.max(-90, Math.min(90, this.rotationX));

            // 减速
            this.velocityX *= this.deceleration;
            this.velocityY *= this.deceleration;

            // 更新显示
            this.updateTransform();

            // 继续或停止
            if (Math.abs(this.velocityX) > 0.01 || Math.abs(this.velocityY) > 0.01) {
                this.animationId = requestAnimationFrame(animateInertia);
            } else {
                this.animationId = null;
                // 惯性结束，保持暂停
                this.cube.classList.add('paused');
            }
        };

        // 取消之前的动画
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
        }

        animateInertia();
    }

    togglePause() {
        this.isPaused = !this.isPaused;

        if (this.isPaused) {
            // 暂停：停止所有动画，保持当前角度
            this.cube.classList.add('paused');
            if (this.animationId) {
                cancelAnimationFrame(this.animationId);
                this.animationId = null;
            }
        } else {
            // 恢复：移除暂停类，CSS动画会自动继续
            this.cube.classList.remove('paused');
        }
    }

    reset() {
        // 重置到初始角度
        this.rotationX = 25;
        this.rotationY = 45;
        this.velocityX = 0;
        this.velocityY = 0;
        this.isPaused = false;

        // 移除暂停类，恢复CSS动画
        this.cube.classList.remove('paused', 'dragging');

        // 更新显示
        this.updateTransform();

        // 停止惯性动画
        if (this.animationId) {
            cancelAnimationFrame(this.animationId);
            this.animationId = null;
        }
    }

    updateTransform() {
        // 应用旋转角度
        this.cube.style.transform = `rotateX(${this.rotationX}deg) rotateY(${this.rotationY}deg)`;
    }

    animate() {
        // 主要动画循环（用于非拖动时的状态更新）
        // 这里可以添加其他动画效果
        requestAnimationFrame(() => this.animate());
    }
}

// DOM 加载完成后执行
document.addEventListener('DOMContentLoaded', function() {
    // 初始化粒子背景 - 各区域独立实例
    // Hero区域 - 主粒子系统，青色，标准密度
    window.heroParticles = new ParticleSystem('particles-canvas', {
        density: 15000,
        color: '0, 217, 255',
        connectionDistance: 120,
        mouseConnectionDistance: 150
    });

    // About区域 - 淡青色，低密度，更柔和
    window.aboutParticles = new ParticleSystem('about-canvas', {
        density: 20000,
        color: '100, 200, 255',
        connectionDistance: 100,
        mouseConnectionDistance: 120,
        maxSpeed: 0.8
    });

    // Experience区域 - 淡紫色，垂直运动倾向
    window.experienceParticles = new ParticleSystem('experience-canvas', {
        density: 18000,
        color: '180, 160, 255',
        connectionDistance: 110,
        mouseConnectionDistance: 130,
        maxSpeed: 0.9
    });

    // Contact区域 - 白色/银色，汇聚效果
    window.contactParticles = new ParticleSystem('contact-canvas', {
        density: 16000,
        color: '200, 220, 255',
        connectionDistance: 130,
        mouseConnectionDistance: 160,
        maxSpeed: 1.2
    });

    // 初始化立方体交互控制器
    const cubeElement = document.querySelector('.cube');
    if (cubeElement) {
        window.cubeController = new CubeController(cubeElement);
    }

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

        
        // 更新滚动进度条
        const scrollProgressBar = document.querySelector(".scroll-progress-bar");
        if (scrollProgressBar) {
            const scrollHeight = document.documentElement.scrollHeight - document.documentElement.clientHeight;
            const progress = scrollHeight > 0 ? (scrollTop / scrollHeight) * 100 : 0;
            scrollProgressBar.style.width = `${progress}%`;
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

    // 控制台欢迎信息
    console.log('%c👷 结构工程师个人主页', 'color: #00d9ff; font-size: 18px; font-weight: bold;');
    console.log('%c欢迎访问我的个人主页！', 'color: #b0b0c0; font-size: 14px;');
    console.log('%c设计理念: 安全 · 创新 · 精准 · 可靠', 'color: #00d9ff; font-size: 12px;');

    // 人才链接点击弹窗
    const talentLink = document.querySelector('.talent-link');
    const talentModal = document.getElementById('talent-modal');
    const talentModalClose = document.querySelector('.talent-modal-close');

    if (talentLink && talentModal) {
        // 点击链接打开弹窗
        talentLink.addEventListener('click', function() {
            talentModal.classList.add('active');
            document.body.style.overflow = 'hidden'; // 禁止背景滚动
        });

        // 点击关闭按钮关闭弹窗
        if (talentModalClose) {
            talentModalClose.addEventListener('click', function() {
                talentModal.classList.remove('active');
                document.body.style.overflow = '';
            });
        }

        // 点击弹窗背景关闭弹窗
        talentModal.addEventListener('click', function(e) {
            if (e.target === talentModal) {
                talentModal.classList.remove('active');
                document.body.style.overflow = '';
            }
        });

        // ESC键关闭弹窗
        document.addEventListener('keydown', function(e) {
            if (e.key === 'Escape' && talentModal.classList.contains('active')) {
                talentModal.classList.remove('active');
                document.body.style.overflow = '';
            }
        });
    }

    // 二维码图片切换功能
    const qrToggle = document.getElementById('qr-toggle');
    if (qrToggle) {
        qrToggle.addEventListener('click', function() {
            this.classList.toggle('show-main');

            // 更新提示文字
            const qrNote = document.querySelector('.qr-note');
            if (qrNote) {
                if (this.classList.contains('show-main')) {
                    qrNote.textContent = '点击二维码换回泡泡';
                } else {
                    qrNote.textContent = '我是肥猫泡泡';
                }
            }
        });
    }

});