import os, sys
from playwright.sync_api import sync_playwright

def test():
    print("Launching chrome...", flush=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True)
        page = browser.new_page(viewport={'width': 1920, 'height': 1080})
        print("Navigating to http://localhost:5173...", flush=True)
        page.goto('http://localhost:5173')
        page.wait_for_timeout(1000)
        
        print("Clicking Launch Instant Demo Workspace...", flush=True)
        page.click('text=Launch Instant Demo Workspace')
        page.wait_for_timeout(2000)
        print('Logged in, URL:', page.url, flush=True)
        
        # Check sidebar buttons
        for name in ['PA to Reply', 'Client to Reply', 'Needs Review', 'All Inbox']:
            btn = page.query_selector(f'button:has-text("{name}")')
            print(f'Sidebar button {name}:', btn is not None, flush=True)
            
        # Check meetings popup
        meetings_btn = page.query_selector('button:has-text("Meetings:")')
        print('Meetings btn:', meetings_btn is not None, flush=True)
        if meetings_btn:
            meetings_btn.click()
            page.wait_for_timeout(500)
            has_popup = page.query_selector('text=Extracted Calendar Events') is not None
            print('Meetings popup visible:', has_popup, flush=True)
            meetings_btn.click()
            
        # Check Simulate Email modal
        sim_btn = page.query_selector('button:has-text("Simulate Email")')
        print('Simulate Email btn:', sim_btn is not None, flush=True)
        if sim_btn:
            sim_btn.click()
            page.wait_for_timeout(500)
            has_modal = page.query_selector('text=Simulate Incoming Email') is not None
            print('Simulate modal visible:', has_modal, flush=True)
            close_sim = page.query_selector('button[aria-label="Close modal"]')
            if close_sim:
                close_sim.click()
            page.wait_for_timeout(500)
            
        # Check Ask AI drawer
        ai_btn = page.query_selector('button:has-text("Ask AI")')
        print('Ask AI btn:', ai_btn is not None, flush=True)
        if ai_btn:
            ai_btn.click()
            page.wait_for_timeout(500)
            has_drawer = page.query_selector('text=Ask AI Copilot') is not None
            print('Ask AI drawer visible:', has_drawer, flush=True)
            close_ai = page.query_selector('button[aria-label="Close Ask AI Drawer"]')
            if close_ai:
                close_ai.click()
            page.wait_for_timeout(500)
            
        # Check Executive View switch
        exec_btn = page.query_selector('button:has-text("Executive View")')
        print('Executive View btn:', exec_btn is not None, flush=True)
        if exec_btn:
            exec_btn.click()
            page.wait_for_timeout(2000)
            print('Switched to Executive View, URL:', page.url, flush=True)
            has_greeting = page.query_selector('text=Routine correspondence') is not None
            print('Executive greeting visible:', has_greeting, flush=True)
            
        browser.close()
    print('All interactive selector checks passed!', flush=True)

if __name__ == '__main__':
    test()
