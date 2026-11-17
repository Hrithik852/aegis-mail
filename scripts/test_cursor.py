import os
from playwright.sync_api import sync_playwright

CURSOR_INIT_JS = """
window.__initFakeCursor = function() {
    if (document.getElementById('fake-cursor')) return;
    
    // Add ripple animation keyframes
    const style = document.createElement('style');
    style.id = 'cursor-style';
    style.innerHTML = `
        @keyframes cursor-click-wave {
            0% { transform: scale(0.6); opacity: 0.9; }
            100% { transform: scale(2.6); opacity: 0; }
        }
        .cursor-animating {
            animation: cursor-click-wave 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards;
        }
    `;
    document.head.appendChild(style);

    const c = document.createElement('div');
    c.id = 'fake-cursor';
    c.style.position = 'fixed';
    c.style.top = '0';
    c.style.left = '0';
    c.style.width = '24px';
    c.style.height = '24px';
    c.style.zIndex = '99999999';
    c.style.pointerEvents = 'none';
    c.style.transform = 'translate3d(500px, 400px, 0)';
    c.style.willChange = 'transform';
    c.innerHTML = `
        <div style="position:relative; width:24px; height:24px;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" style="filter: drop-shadow(0 2px 5px rgba(0,0,0,0.6));">
                <path d="M4 2L18 11.5L11.5 13L9 20L4 2Z" fill="#ffffff" stroke="#09090b" stroke-width="1.8" stroke-linejoin="round"/>
            </svg>
            <div id="cursor-ripple-ring" style="position:absolute; top:-6px; left:-6px; width:28px; height:28px; border-radius:50%; border:2px solid #818cf8; pointer-events:none; opacity:0;"></div>
        </div>
    `;
    document.body.appendChild(c);
};

window.__moveFakeCursor = function(x, y) {
    window.__initFakeCursor();
    const c = document.getElementById('fake-cursor');
    if (c) {
        c.style.transform = 'translate3d(' + x + 'px, ' + y + 'px, 0)';
    }
};

window.__pulseFakeCursor = function() {
    window.__initFakeCursor();
    const ring = document.getElementById('cursor-ripple-ring');
    if (ring) {
        ring.classList.remove('cursor-animating');
        void ring.offsetWidth;
        ring.classList.add('cursor-animating');
    }
};
"""

def test():
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True)
        page = browser.new_page(viewport={'width': 1920, 'height': 1080})
        page.goto('http://localhost:5173')
        page.wait_for_timeout(1000)
        page.evaluate(CURSOR_INIT_JS)
        page.evaluate("window.__initFakeCursor()")
        page.evaluate("window.__moveFakeCursor(600, 400)")
        page.evaluate("window.__pulseFakeCursor()")
        page.wait_for_timeout(100)
        page.screenshot(path='cursor_test.png')
        print("Cursor test screenshot saved!")
        browser.close()

if __name__ == '__main__':
    test()
