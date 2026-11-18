import os
import sys
import time
from playwright.sync_api import sync_playwright

os.makedirs('screenshots', exist_ok=True)

VIEWPORTS = [
    {'name': 'mobile_375', 'width': 375, 'height': 812},
    {'name': 'tablet_768', 'width': 768, 'height': 1024},
    {'name': 'desktop_1280', 'width': 1280, 'height': 800},
]

results = []

def record(test_name, passed, detail=""):
    results.append({'test': test_name, 'passed': passed, 'detail': detail})
    status = "✅ PASS" if passed else "❌ FAIL"
    print(f"{status} | {test_name} {f'({detail})' if detail else ''}", flush=True)

with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome', headless=True)
    
    print("\n--- Initializing Session ---", flush=True)
    page = browser.new_page(viewport={'width': 1280, 'height': 800})
    page.goto('http://localhost:5173')
    page.wait_for_timeout(1500)
    
    launch_btn = page.query_selector('text=Launch Instant Demo Workspace')
    if launch_btn:
        print("Launching instant demo workspace...", flush=True)
        launch_btn.click()
        page.wait_for_url('**/dashboard', timeout=15000)
        page.wait_for_timeout(2000)
    
    storage = page.context.storage_state()
    page.close()
    
    for vp in VIEWPORTS:
        print(f"\n==========================================", flush=True)
        print(f"Testing Viewport: {vp['name']} ({vp['width']}x{vp['height']})", flush=True)
        print(f"==========================================", flush=True)
        
        context = browser.new_context(viewport={'width': vp['width'], 'height': vp['height']}, storage_state=storage)
        vpage = context.new_page()
        
        # 1. Navigate to Dashboard
        vpage.goto('http://localhost:5173/dashboard')
        vpage.wait_for_timeout(2000)
        
        # Check horizontal scroll on dashboard
        scroll_width = vpage.evaluate("document.documentElement.scrollWidth")
        inner_width = vpage.evaluate("window.innerWidth")
        has_horiz_scroll = scroll_width > inner_width
        record(
            f"{vp['name']}: No horizontal scroll on Assistant Dashboard",
            not has_horiz_scroll,
            f"scrollWidth={scroll_width}, innerWidth={inner_width}"
        )
        
        if vp['width'] < 768:
            # Screenshot of mobile list
            vpage.screenshot(path=f"screenshots/{vp['name']}_assistant_list.png")
            
            # Check sidebar drawer
            sidebar_btn = vpage.query_selector('button[aria-label="Open sidebar"]')
            if sidebar_btn:
                sidebar_btn.click()
                vpage.wait_for_timeout(500)
                drawer_open = vpage.query_selector('text=Command Center') is not None
                record(f"{vp['name']}: Sidebar drawer opens", drawer_open)
                vpage.screenshot(path=f"screenshots/{vp['name']}_assistant_sidebar.png")
                
                close_btn = vpage.query_selector('button[aria-label="Close sidebar"]')
                if close_btn:
                    close_btn.click()
                vpage.wait_for_timeout(500)
                record(f"{vp['name']}: Sidebar drawer closes", vpage.query_selector('button[aria-label="Close sidebar"]') is None)
            
            # Check meetings bottom sheet
            meetings_btn = vpage.query_selector('button[aria-label="Meetings"]')
            if meetings_btn:
                meetings_btn.click()
                vpage.wait_for_timeout(500)
                sheet = vpage.query_selector('text=Upcoming Meetings')
                record(f"{vp['name']}: Meetings bottom sheet opens", sheet is not None)
                vpage.screenshot(path=f"screenshots/{vp['name']}_assistant_meetings.png")
                
                close_m = vpage.query_selector('button[aria-label="Close meetings sheet"]')
                if close_m:
                    close_m.click()
                vpage.wait_for_timeout(500)
            
            # Check mobile list -> detail -> back flow
            # Find a thread item in thread list
            thread_item = vpage.locator('div[role="button"]:has(h4)').first
            if thread_item.count() > 0:
                thread_item.click()
                vpage.wait_for_timeout(600)
                back_btn = vpage.query_selector('button[aria-label="Back to thread list"]')
                record(f"{vp['name']}: Mobile thread tap opens ThreadInspector with Back button", back_btn is not None)
                vpage.screenshot(path=f"screenshots/{vp['name']}_assistant_detail.png")
                
                if back_btn:
                    back_btn.click()
                    vpage.wait_for_timeout(600)
                    back_hidden = vpage.query_selector('button[aria-label="Back to thread list"]') is None
                    record(f"{vp['name']}: Back button returns to ThreadList", back_hidden)
            
            # Simulate Email modal
            sim_btn = vpage.query_selector('button[title="Simulate Incoming Email"]')
            if sim_btn:
                sim_btn.click()
                vpage.wait_for_timeout(500)
                modal = vpage.query_selector('text=Simulate Incoming Email')
                record(f"{vp['name']}: Simulate Email modal opens", modal is not None)
                vpage.screenshot(path=f"screenshots/{vp['name']}_simulate_modal.png")
                close_modal = vpage.query_selector('button[aria-label="Close modal"]')
                if close_modal:
                    close_modal.click()
                vpage.wait_for_timeout(500)

            # Ask AI drawer
            ai_btn = vpage.query_selector('button[title="Ask AI Copilot"]')
            if ai_btn:
                ai_btn.click()
                vpage.wait_for_timeout(500)
                ai_drawer = vpage.query_selector('text=Ask Inbox Copilot')
                record(f"{vp['name']}: Ask AI drawer opens", ai_drawer is not None)
                vpage.screenshot(path=f"screenshots/{vp['name']}_ask_ai_drawer.png")
                close_ai = vpage.query_selector('button[aria-label="Close Ask AI Drawer"]')
                if close_ai:
                    close_ai.click()
                vpage.wait_for_timeout(500)

        elif vp['width'] == 768:
            vpage.screenshot(path=f"screenshots/{vp['name']}_assistant.png")
            sidebar_btn = vpage.query_selector('button[aria-label="Open sidebar"]')
            record(f"{vp['name']}: Tablet hamburger button present", sidebar_btn is not None)
            if sidebar_btn:
                sidebar_btn.click()
                vpage.wait_for_timeout(500)
                record(f"{vp['name']}: Tablet sidebar drawer opens", vpage.query_selector('text=Command Center') is not None)
                close_btn = vpage.query_selector('button[aria-label="Close sidebar"]')
                if close_btn: close_btn.click()
                vpage.wait_for_timeout(500)
            
        else: # Desktop 1280
            vpage.screenshot(path=f"screenshots/{vp['name']}_assistant.png")
            has_sidebar = vpage.query_selector('aside[aria-label="Email triage folders"]') is not None
            record(f"{vp['name']}: Desktop 3-pane layout intact", has_sidebar)

        # 2. Client Portal Tests
        vpage.goto('http://localhost:5173/client')
        vpage.wait_for_timeout(2000)
        
        scroll_width_client = vpage.evaluate("document.documentElement.scrollWidth")
        inner_width_client = vpage.evaluate("window.innerWidth")
        has_client_scroll = scroll_width_client > inner_width_client
        record(
            f"{vp['name']}: No horizontal scroll on Client Portal",
            not has_client_scroll,
            f"scrollWidth={scroll_width_client}, innerWidth={inner_width_client}"
        )
        
        vpage.screenshot(path=f"screenshots/{vp['name']}_client_portal.png")
        
        # Test inspect thread drawer on client portal
        inspect_btn = vpage.query_selector('button:has-text("Inspect thread")')
        if inspect_btn:
            inspect_btn.click()
            vpage.wait_for_timeout(500)
            client_drawer = vpage.query_selector('text=Original Thread History')
            record(f"{vp['name']}: ClientThreadDrawer opens", client_drawer is not None)
            close_drawer = vpage.query_selector('button[aria-label="Close drawer"]')
            if close_drawer:
                close_drawer.click()
            vpage.wait_for_timeout(500)
            
        context.close()
        
    browser.close()

print("\n================== SUMMARY ==================", flush=True)
total = len(results)
passed = sum(1 for r in results if r['passed'])
failed = total - passed
print(f"Total: {total} | Passed: {passed} | Failed: {failed}", flush=True)
if failed > 0:
    sys.exit(1)
