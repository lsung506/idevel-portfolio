// 서브탭에서 필요할 때만 불러올 Swiper 주소 (이 파일 기준 ../_lib/)
const SWIPER_SRC = document.currentScript.src.replace(/js\/common\.js.*$/,'_lib/swiper-bundle.min.js');

// 헤더/푸터 인클루드(include.js)가 끝난 뒤 실행. include.js가 없는 페이지는 DOMContentLoaded 후 실행
const commonReady = window.includeReady || new Promise((resolve) => {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", resolve);
    else resolve();
});

// 스크롤 등장 효과(AOS) : aos.js를 불러온 페이지에서만 실행, 움직임 줄이기 설정이면 끔
commonReady.then(() => {
    if (!window.AOS) return;
    AOS.init({ duration: 700, disable: window.matchMedia('(prefers-reduced-motion: reduce)').matches });
});

commonReady.then(() => {
    //pc header
    const gnb = document.querySelector(".gnb");
    const header = document.querySelector("header");
    if (!gnb || !header) return;

    const gnbItems = gnb.querySelectorAll(":scope > ul > li");

    gnb.addEventListener("mouseenter", () => header.classList.add("on"));
    gnb.addEventListener("mouseleave", () => header.classList.remove("on"));

    gnbItems[0]?.querySelector("a")?.addEventListener("focus", () =>
        header.classList.add("on")
    );
    gnb.querySelector(":scope > ul > li:last-child ul li:last-child a")
        ?.addEventListener("focusout", () => header.classList.remove("on"));

    gnbItems.forEach((item) => {
        item.addEventListener("mouseenter", () => {
            gnbItems.forEach((li) => li.classList.remove("on"));
            item.classList.add("on");
        });
        item.addEventListener("mouseleave", () => item.classList.remove("on"));
    });

    // mo header
    const menuBtn = document.querySelector('.menu-btn');
    const menuCloseBtn = document.querySelector('.m-close');
    const aside = document.querySelector('#aside');

    // 웹접근성 : 열림 상태(aria-expanded)를 알리고, 열면 닫기 버튼으로 / 닫으면 메뉴 버튼으로 초점 이동, Esc로 닫기
    const openMenu = () => {
        aside.classList.add('on');
        menuBtn.setAttribute('aria-expanded', 'true');
        menuCloseBtn.focus();
    };
    const closeMenu = () => {
        aside.classList.remove('on');
        menuBtn.setAttribute('aria-expanded', 'false');
        menuBtn.focus();
    };
    menuBtn.addEventListener('click', openMenu);
    menuCloseBtn.addEventListener('click', closeMenu);
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && aside.classList.contains('on')) closeMenu();
    });
    const menuItems = document.querySelectorAll('.menu-list > li');

    menuItems.forEach((li) => {
        li.addEventListener('click', (e) => {
            e.stopPropagation();

            menuItems.forEach(el => el.classList.remove('active'));

            li.classList.add('active');
        });
    });

    // 서브탭 : 탭이 화면보다 넘칠 때만 Swiper를 늦게 불러와서 적용 (첫 화면 속도를 위해)
    // - Swiper를 받기 전에는 CSS 가로 스크롤로 동작
    // - 페이지를 다 그린 뒤 여유 있을 때 받음. 그 전에 탭을 만지면 바로 받음
    const subTab = document.querySelector('.sub-tab .tab-scroll');
    if (subTab) {
        const track = subTab.querySelector('ul');
        const activeTab = track.querySelector('li.active');
        const overflows = () => track.scrollWidth > subTab.clientWidth + 1;
        // 탭 목록 양옆 여백 (CSS의 ul padding 값). 끝 탭이 선택돼도 화면 끝에 붙지 않게 씀
        const edge = parseFloat(getComputedStyle(track).paddingRight) || 0;

        // 받기 전 : 활성 탭이 잘리면 보일 만큼 스크롤 (오른쪽 여백 포함)
        if (activeTab) {
            const overflow = activeTab.offsetLeft + activeTab.offsetWidth + edge - subTab.clientWidth;
            if (overflow > 0) subTab.scrollLeft = overflow;
        }

        let loading = null;
        const loadSwiper = () => loading || (loading = window.Swiper ? Promise.resolve() : new Promise((resolve, reject) => {
            const s = document.createElement('script');
            s.src = SWIPER_SRC;
            s.onload = resolve;
            s.onerror = reject;
            document.head.appendChild(s);
        }));

        const initSwiper = () => {
            if (subTab.swiper || !overflows()) return; // 탭이 다 보이면 받지 않음
            loadSwiper().then(() => {
                if (subTab.swiper) return;
                subTab.scrollLeft = 0;
                subTab.classList.add('swiper');
                track.classList.add('swiper-wrapper');
                track.querySelectorAll('li').forEach((li) => li.classList.add('swiper-slide'));
                const subTabSwiper = new Swiper(subTab, {
                    slidesPerView: 'auto',
                    freeMode: true,
                    centerInsufficientSlides: true,
                    // 양옆 여백 : Swiper는 ul padding을 계산하지 않아서 여기서 따로 줌 (CSS에서 padding은 0으로)
                    slidesOffsetBefore: edge,
                    slidesOffsetAfter: edge,
                    // 웹접근성 : 탭 메뉴는 링크 목록이라 Swiper가 붙이는 슬라이드 역할(role="group")을 쓰지 않음
                    a11y: { enabled: false },
                    breakpoints: {
                        0: { spaceBetween: 0 },
                        769: { spaceBetween: 10 }
                    }
                });
                // 활성 탭이 화면 밖으로 잘릴 때만 보일 만큼 이동 (오른쪽 여백 포함, 끝을 넘지 않게)
                if (activeTab && !subTabSwiper.isLocked) {
                    const target = subTabSwiper.width - edge - (activeTab.offsetLeft + activeTab.offsetWidth);
                    if (target < subTabSwiper.translate) subTabSwiper.translateTo(Math.max(target, subTabSwiper.maxTranslate()), 0);
                }
            }).catch(() => { loading = null; }); // 못 받으면 CSS 가로 스크롤 그대로 사용
        };

        const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
        const later = () => idle(initSwiper);
        if (document.readyState === 'complete') later();
        else window.addEventListener('load', later, { once: true });
        subTab.addEventListener('pointerdown', initSwiper, { once: true });
        window.addEventListener('resize', () => { if (!subTab.swiper && loading === null && document.readyState === 'complete') initSwiper(); });
    }



});



