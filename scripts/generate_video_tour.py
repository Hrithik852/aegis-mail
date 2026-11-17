import os
import sys
import time
import math
import wave
import asyncio
import subprocess
import edge_tts
import imageio_ffmpeg
from playwright.sync_api import sync_playwright

OUTPUT_DIR = os.path.abspath("videos")
os.makedirs(OUTPUT_DIR, exist_ok=True)
RAW_VIDEO_DIR = os.path.join(OUTPUT_DIR, "raw")
os.makedirs(RAW_VIDEO_DIR, exist_ok=True)
AUDIO_DIR = os.path.join(OUTPUT_DIR, "audio")
os.makedirs(AUDIO_DIR, exist_ok=True)

VOICE = "en-US-ChristopherNeural"

CURSOR_INIT_JS = """
window.__initFakeCursor = function() {
    if (document.getElementById('fake-cursor')) return;
    
    const style = document.createElement('style');
    style.id = 'cursor-style';
    style.innerHTML = `
        @keyframes cursor-click-wave {
            0% { transform: scale(0.6); opacity: 0.95; }
            100% { transform: scale(2.8); opacity: 0; }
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
    c.style.transform = 'translate3d(960px, 540px, 0)';
    c.style.willChange = 'transform';
    c.innerHTML = `
        <div style="position:relative; width:24px; height:24px;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" style="filter: drop-shadow(0 3px 6px rgba(0,0,0,0.65));">
                <path d="M4 2L18 11.5L11.5 13L9 20L4 2Z" fill="#ffffff" stroke="#09090b" stroke-width="1.8" stroke-linejoin="round"/>
            </svg>
            <div id="cursor-ripple-ring" style="position:absolute; top:-6px; left:-6px; width:28px; height:28px; border-radius:50%; border:2.5px solid #818cf8; pointer-events:none; opacity:0;"></div>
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

class SmoothCursor:
    def __init__(self, page):
        self.page = page
        self.x = 960
        self.y = 540

    def init(self):
        self.page.evaluate(CURSOR_INIT_JS)
        self.page.evaluate(f"window.__moveFakeCursor({self.x}, {self.y})")

    def move_to(self, target_x, target_y, duration=0.45, steps=18):
        self.init()
        start_x, start_y = self.x, self.y
        step_delay = duration / steps
        for i in range(1, steps + 1):
            t = i / steps
            ease = 0.5 - 0.5 * math.cos(math.pi * t)
            cur_x = start_x + (target_x - start_x) * ease
            cur_y = start_y + (target_y - start_y) * ease
            self.page.evaluate(f"window.__moveFakeCursor({cur_x:.1f}, {cur_y:.1f})")
            time.sleep(step_delay)
        self.x = target_x
        self.y = target_y

    def click_at(self, target_x, target_y):
        self.move_to(target_x, target_y)
        self.page.evaluate("window.__pulseFakeCursor()")
        time.sleep(0.12)
        self.page.mouse.click(target_x, target_y)
        time.sleep(0.18)

    def click_element(self, selector, offset_x=0, offset_y=0):
        self.init()
        elem = self.page.query_selector(selector)
        if not elem:
            return False
        box = elem.bounding_box()
        if not box:
            return False
        center_x = box['x'] + box['width'] / 2 + offset_x
        center_y = box['y'] + box['height'] / 2 + offset_y
        self.click_at(center_x, center_y)
        return True

    def hover_element(self, selector, duration=0.4):
        self.init()
        elem = self.page.query_selector(selector)
        if not elem:
            return False
        box = elem.bounding_box()
        if not box:
            return False
        center_x = box['x'] + box['width'] / 2
        center_y = box['y'] + box['height'] / 2
        self.move_to(center_x, center_y, duration=duration)
        return True


SCENES = [
    {
        "id": "scene_1",
        "tag": "OVERVIEW",
        "title": "Aegis.mail Executive Command Center",
        "subtitle": "High-Craft Obsidian Glass UI • Built with Gemini 2.5 Flash",
        "narration": (
            "Welcome to Aegis dot mail. If you've ever watched an executive drown under hundreds of unread emails, "
            "or an executive assistant struggle to separate routine correspondence from high-stakes decisions, "
            "this platform was built for you. Built with a responsive Obsidian glass interface, Aegis unites Personal "
            "Assistants and executives into a seamless, high-velocity workflow. Let's step inside our demo workspace."
        ),
        "run": "run_scene_1"
    },
    {
        "id": "scene_2",
        "tag": "PANE 1 & 2",
        "title": "Reply Responsibility Queues & Live Feed",
        "subtitle": "AI isolates PA workflows from true executive bottlenecks",
        "narration": (
            "We are now in the Assistant Command Center, featuring a clean three-pane architecture. "
            "On the left, Google Gemini automatically sorts incoming correspondence into dedicated responsibility queues. "
            "Operational emails go to PA to Reply. High-stakes bottlenecks are routed to Client to Reply. "
            "Ambiguous messages land in Needs Review, and transactional receipts go to No Reply Needed. "
            "Notice how the middle feed updates instantly with full de-congested breathing room."
        ),
        "run": "run_scene_2"
    },
    {
        "id": "scene_3",
        "tag": "METRICS & CALENDAR",
        "title": "Extracted Calendar Events & Live KPI Metrics",
        "subtitle": "AI extracts meeting dates, times, and conference links",
        "narration": (
            "At the top of the middle pane, single-line telemetry pills provide real-time workload visibility at a glance. "
            "Even better, background triage automatically detects calendar events. "
            "Clicking Meetings reveals an unclipped popover displaying scheduled appointments, dates, and call links, "
            "extracted straight from email bodies with zero manual effort."
        ),
        "run": "run_scene_3"
    },
    {
        "id": "scene_4",
        "tag": "PANE 3: TELEMETRY",
        "title": "Thread Inspector & Executive Bottlenecks",
        "subtitle": "Transparent AI reasoning, confidence meters, and urgency scoring",
        "narration": (
            "Selecting any conversation opens the Thread Inspector on the right. "
            "The AI Telemetry card breaks down Gemini's triage decision: we see a ninety-four percent confidence score, "
            "critical urgency rating, and right here in amber, the exact reason why Elena's direct sign-off is required: "
            "valuation terms and board seat allocation."
        ),
        "run": "run_scene_4"
    },
    {
        "id": "scene_5",
        "tag": "AI COMPOSER",
        "title": "Context-Aware AI Reply Composer",
        "subtitle": "Multi-tone executive drafting with 1-click execution",
        "narration": (
            "Directly beneath the message timeline is the AI Reply Composer. "
            "Assistants can select pre-tuned tones such as Concise Executive or Warm and Diplomatic, "
            "add specific instructions, and generate complete context-aware draft replies in seconds. "
            "The draft can be edited and dispatched with a single click."
        ),
        "run": "run_scene_5"
    },
    {
        "id": "scene_6",
        "tag": "LIVE SIMULATOR",
        "title": "Live Incoming Email Ingestion & Triage",
        "subtitle": "Demonstrates real-time Gemini parsing and live UI updates",
        "narration": (
            "To demonstrate real-time email ingestion, we can open the Email Simulator. "
            "Selecting a preset scenario, such as an urgent Series B Term Sheet, sends the payload through "
            "the live Gemini triage pipeline, immediately categorizing and surfacing the thread."
        ),
        "run": "run_scene_6"
    },
    {
        "id": "scene_7",
        "tag": "COPILOT Q&A",
        "title": "Ask AI Copilot — Natural Language Inbox Q&A",
        "subtitle": "Synthesizes cross-thread intelligence with clickable citations",
        "narration": (
            "Pressing Command-K or clicking Ask AI opens our conversational Copilot. "
            "Assistants can ask complex queries across the entire inbox. "
            "Gemini synthesizes actionable answers with clickable cited thread badges that navigate directly to the source email."
        ),
        "run": "run_scene_7"
    },
    {
        "id": "scene_8",
        "tag": "EXECUTIVE PORTAL",
        "title": "Minimalist Client Portal & 1-Click Delegation",
        "subtitle": "Zero distraction executive briefing with decision cards",
        "narration": (
            "Now let's switch perspectives. What does the busy CEO see? "
            "Toggling to the Executive View opens the distraction-free Client Portal. "
            "Executives are only presented with decisions that strictly require their sign-off. "
            "With two clicks, the executive can review the summary and delegate the task back to their assistant with clear guidance."
        ),
        "run": "run_scene_8"
    },
    {
        "id": "scene_9",
        "tag": "FEEDBACK LOOP",
        "title": "Bi-Directional Delegation Loop Closed",
        "subtitle": "Executive instructions directly guide the assistant's AI composer",
        "narration": (
            "Returning to the Assistant View, notice how the feedback loop closes seamlessly. "
            "The executive's delegation note is attached directly to the message timeline, "
            "and our AI Reply Composer automatically pulls in that guidance with a prominent banner, "
            "ensuring the assistant has full context to execute."
        ),
        "run": "run_scene_9"
    },
    {
        "id": "scene_10",
        "tag": "SUMMARY",
        "title": "Production-Ready Executive Email Superpowers",
        "subtitle": "Aegis.mail — Built for high-leverage teams and rapid execution",
        "narration": (
            "Aegis dot mail eliminates executive inbox fatigue while giving personal assistants "
            "superpower triage tools. The application is completely live, responsive, and ready for deployment. "
            "Thank you for watching."
        ),
        "run": "run_scene_10"
    }
]

async def generate_speech_async(text, out_mp3):
    communicate = edge_tts.Communicate(text, VOICE)
    await communicate.save(out_mp3)

def generate_speech(text, out_mp3):
    asyncio.run(generate_speech_async(text, out_mp3))

def convert_mp3_to_wav(in_mp3, out_wav):
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    cmd = [ffmpeg_exe, "-y", "-i", in_mp3, "-ar", "24000", "-ac", "1", out_wav]
    subprocess.run(cmd, capture_output=True, check=True)

def get_wav_duration(path):
    with wave.open(path, 'rb') as wf:
        return wf.getnframes() / float(wf.getframerate())

def create_silence_frames(duration_sec, framerate=24000, nchannels=1, sampwidth=2):
    nframes = int(duration_sec * framerate)
    return b'\x00' * (nframes * nchannels * sampwidth)

def update_hud(page, scene_idx, scene):
    script = f"""
    let hud = document.getElementById('presenter-hud');
    if (!hud) {{
        hud = document.createElement('div');
        hud.id = 'presenter-hud';
        hud.style.position = 'fixed';
        hud.style.top = '62px';
        hud.style.left = '50%';
        hud.style.transform = 'translateX(-50%)';
        hud.style.zIndex = '999999';
        hud.style.display = 'flex';
        hud.style.alignItems = 'center';
        hud.style.gap = '14px';
        hud.style.padding = '8px 20px';
        hud.style.borderRadius = '9999px';
        hud.style.backgroundColor = 'rgba(12, 12, 16, 0.94)';
        hud.style.backdropFilter = 'blur(16px)';
        hud.style.border = '1px solid rgba(99, 102, 241, 0.4)';
        hud.style.boxShadow = '0 12px 36px rgba(0, 0, 0, 0.85), 0 0 20px rgba(99, 102, 241, 0.2)';
        hud.style.color = '#f4f4f5';
        hud.style.fontFamily = 'Inter, -apple-system, sans-serif';
        hud.style.pointerEvents = 'none';
        hud.style.transition = 'all 0.3s ease';
        document.body.appendChild(hud);
    }}
    hud.innerHTML = `
        <div style="display:flex; align-items:center; gap:6px; background:rgba(99, 102, 241, 0.2); border:1px solid rgba(99, 102, 241, 0.45); padding:3px 10px; border-radius:9999px; font-size:11px; font-weight:700; color:#c7d2fe; font-family:'JetBrains Mono', monospace; letter-spacing:0.04em;">
            <span style="width:7px; height:7px; border-radius:50%; background:#818cf8; box-shadow:0 0 8px #818cf8; display:inline-block;"></span>
            {scene['tag']} • {scene_idx + 1}/10
        </div>
        <div style="display:flex; flex-direction:column; gap:1px;">
            <div style="font-size:13px; font-weight:600; color:#ffffff; line-height:1.2;">{scene['title']}</div>
            <div style="font-size:11px; color:#a1a1aa; line-height:1.2;">{scene['subtitle']}</div>
        </div>
    `;
    """
    page.evaluate(script)

# Scene runner functions with SmoothCursor
def run_scene_1(page, cursor, duration):
    # Smooth cursor moves to Demo Workspace button and clicks
    cursor.move_to(960, 480, duration=0.8)
    time.sleep(0.5)
    cursor.click_element('text=Launch Instant Demo Workspace')
    page.wait_for_timeout(2500)
    cursor.init()
    # Gentle exploration hover
    cursor.move_to(500, 300, duration=0.8)
    remaining = max(1.0, duration - 4.5)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_2(page, cursor, duration):
    cursor.init()
    # Click through sidebar queues smoothly
    queues = ['PA to Reply', 'Client to Reply', 'Needs Review', 'No Reply Needed', 'All Inbox']
    step_time = (duration - 2.0) / len(queues)
    for name in queues:
        cursor.click_element(f'button:has-text("{name}")')
        page.wait_for_timeout(int(step_time * 1000))

def run_scene_3(page, cursor, duration):
    cursor.init()
    # Move to Meetings button and click
    cursor.click_element('button:has-text("Meetings")')
    page.wait_for_timeout(int(duration * 0.4 * 1000))
    # Hover over popover
    cursor.move_to(650, 180, duration=0.5)
    page.wait_for_timeout(1000)
    # Close popover by clicking outside or on Meetings button
    cursor.click_element('button:has-text("Meetings")')
    page.wait_for_timeout(800)
    # Toggle Unread filter
    cursor.click_element('button:has-text("Unread Only")')
    page.wait_for_timeout(1000)
    cursor.click_element('button:has-text("Unread Only")')
    remaining = max(1.0, duration * 0.2)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_4(page, cursor, duration):
    cursor.init()
    # Select first thread in list
    cursor.click_element('div.cursor-pointer')
    page.wait_for_timeout(1200)
    # Hover over Responsibility Badge and Confidence Meter
    cursor.move_to(1100, 150, duration=0.6)
    page.wait_for_timeout(1200)
    # Hover over amber bottleneck callout
    cursor.move_to(1100, 260, duration=0.6)
    page.wait_for_timeout(1500)
    # Scroll timeline
    page.evaluate("document.querySelector('div.overflow-y-auto')?.scrollBy({top: 180, behavior: 'smooth'})")
    remaining = max(1.0, duration - 5.0)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_5(page, cursor, duration):
    cursor.init()
    # Scroll down to reply composer
    page.evaluate("document.querySelector('div.overflow-y-auto')?.scrollBy({top: 300, behavior: 'smooth'})")
    page.wait_for_timeout(800)
    # Click Warm & Diplomatic tone pill
    cursor.click_element('button:has-text("Warm & Diplomatic")')
    page.wait_for_timeout(1000)
    cursor.click_element('button:has-text("Concise Executive")')
    page.wait_for_timeout(1000)
    # Move to custom instruction input
    input_elem = page.query_selector('input[placeholder*="Optional tone directions"]')
    if input_elem:
        cursor.click_element('input[placeholder*="Optional tone directions"]')
        input_elem.fill('Confirm receipt and request team availability for Thursday.')
        page.wait_for_timeout(1200)
    remaining = max(1.0, duration - 4.5)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_6(page, cursor, duration):
    cursor.init()
    # Move up to Simulate Email in top bar
    cursor.click_element('button:has-text("Simulate Email")')
    page.wait_for_timeout(1500)
    # Select preset scenario
    cursor.click_element('button:has-text("Urgent Series B Term Sheet")')
    page.wait_for_timeout(1500)
    # Close modal
    close_btn = page.query_selector('button[aria-label="Close modal"]')
    if close_btn:
        cursor.click_element('button[aria-label="Close modal"]')
    remaining = max(1.0, duration - 4.0)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_7(page, cursor, duration):
    cursor.init()
    # Open Ask AI Drawer
    cursor.click_element('button:has-text("Ask AI")')
    page.wait_for_timeout(2000)
    # Click sample question
    sample_btn = page.query_selector('button:has-text("What urgent decisions does Alex need to make?")')
    if sample_btn:
        cursor.click_element('button:has-text("What urgent decisions does Alex need to make?")')
        page.wait_for_timeout(int(duration * 0.45 * 1000))
    # Close drawer
    close_btn = page.query_selector('button[aria-label="Close Ask AI Drawer"]')
    if close_btn:
        cursor.click_element('button[aria-label="Close Ask AI Drawer"]')
    remaining = max(1.0, duration * 0.35)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_8(page, cursor, duration):
    cursor.init()
    # Switch to Executive View
    cursor.click_element('button:has-text("Executive View")')
    page.wait_for_timeout(2500)
    # Hover over Executive Briefing header
    cursor.move_to(800, 200, duration=0.8)
    page.wait_for_timeout(1200)
    # Click Delegate to Assistant button on decision card
    delegate_btn = page.query_selector('button:has-text("Delegate to Assistant")')
    if delegate_btn:
        cursor.click_element('button:has-text("Delegate to Assistant")')
        page.wait_for_timeout(1200)
        # Click quick chip
        chip = page.query_selector('button:has-text("Approve & confirm time")')
        if chip:
            cursor.click_element('button:has-text("Approve & confirm time")')
            page.wait_for_timeout(1000)
    remaining = max(1.0, duration - 6.0)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_9(page, cursor, duration):
    cursor.init()
    # Switch back to Assistant View
    cursor.click_element('button:has-text("Assistant View")')
    page.wait_for_timeout(2500)
    # Click Client to Reply queue
    cursor.click_element('button:has-text("Client to Reply")')
    page.wait_for_timeout(1200)
    # Select first thread
    cursor.click_element('div.cursor-pointer')
    page.wait_for_timeout(1500)
    remaining = max(1.0, duration - 5.5)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_10(page, cursor, duration):
    cursor.init()
    # Return to All Inbox overview
    cursor.click_element('button:has-text("All Inbox")')
    page.wait_for_timeout(1000)
    # Gentle center resting position
    cursor.move_to(960, 540, duration=1.0)
    page.wait_for_timeout(int(duration * 1000))

RUNNERS = {
    "run_scene_1": run_scene_1,
    "run_scene_2": run_scene_2,
    "run_scene_3": run_scene_3,
    "run_scene_4": run_scene_4,
    "run_scene_5": run_scene_5,
    "run_scene_6": run_scene_6,
    "run_scene_7": run_scene_7,
    "run_scene_8": run_scene_8,
    "run_scene_9": run_scene_9,
    "run_scene_10": run_scene_10,
}

def main():
    print("=== Step 1: Generating Humane Neural Audio (edge-tts) ===", flush=True)
    wav_files = []
    durations = []
    
    for idx, scene in enumerate(SCENES):
        out_mp3 = os.path.join(AUDIO_DIR, f"{scene['id']}.mp3")
        out_wav = os.path.join(AUDIO_DIR, f"{scene['id']}.wav")
        print(f"Synthesizing voice for {scene['id']} ({VOICE})...", flush=True)
        generate_speech(scene["narration"], out_mp3)
        convert_mp3_to_wav(out_mp3, out_wav)
        dur = get_wav_duration(out_wav)
        durations.append(dur)
        wav_files.append(out_wav)
        print(f"  -> Duration: {dur:.2f}s", flush=True)
    
    total_audio_time = sum(durations) + len(durations) * 1.5
    print(f"Total narration duration: {total_audio_time:.2f}s (~{total_audio_time/60:.1f} min)", flush=True)

    print("\n=== Step 2: Stitching Master Narration Track ===", flush=True)
    master_wav = os.path.join(OUTPUT_DIR, "master_narration.wav")
    with wave.open(master_wav, 'wb') as out_f:
        with wave.open(wav_files[0], 'rb') as first_f:
            out_f.setparams(first_f.getparams())
            framerate = first_f.getframerate()
            nchannels = first_f.getnchannels()
            sampwidth = first_f.getsampwidth()
        
        for idx, wav_path in enumerate(wav_files):
            with wave.open(wav_path, 'rb') as in_f:
                out_f.writeframes(in_f.readframes(in_f.getnframes()))
            gap = create_silence_frames(1.5, framerate, nchannels, sampwidth)
            out_f.writeframes(gap)
    
    print(f"Master narration audio created: {master_wav}", flush=True)

    print("\n=== Step 3: Recording Browser Walkthrough with Smooth Fake Cursor ===", flush=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True)
        context = browser.new_context(
            record_video_dir=RAW_VIDEO_DIR,
            record_video_size={'width': 1920, 'height': 1080},
            viewport={'width': 1920, 'height': 1080}
        )
        page = context.new_page()
        page.goto('http://localhost:5173')
        page.wait_for_timeout(1500)
        
        cursor = SmoothCursor(page)
        cursor.init()
        
        for idx, scene in enumerate(SCENES):
            scene_dur = durations[idx] + 1.5
            print(f"Executing {scene['id']}: '{scene['title']}' ({scene_dur:.1f}s)...", flush=True)
            update_hud(page, idx, scene)
            runner_fn = RUNNERS[scene["run"]]
            runner_fn(page, cursor, scene_dur)
            
        print("Finishing recording...", flush=True)
        page.wait_for_timeout(1000)
        context.close()
        video_raw_path = page.video.path()
        browser.close()

    print(f"Raw WebM video recorded: {video_raw_path}", flush=True)

    print("\n=== Step 4: Transcoding and Multiplexing Final MP4 Video ===", flush=True)
    ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
    final_mp4 = os.path.join(OUTPUT_DIR, "Aegis_Mail_Product_Tour.mp4")
    
    cmd = [
        ffmpeg_exe, "-y",
        "-i", video_raw_path,
        "-i", master_wav,
        "-c:v", "libx264",
        "-preset", "medium",
        "-crf", "22",
        "-pix_fmt", "yuv420p",
        "-c:a", "aac",
        "-b:a", "192k",
        "-shortest",
        final_mp4
    ]
    
    print("Running FFmpeg...", flush=True)
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print("FFmpeg error:", res.stderr, flush=True)
        sys.exit(1)
        
    size_mb = os.path.getsize(final_mp4) / (1024 * 1024)
    print(f"\n✅ SUCCESS! Video generated at: {final_mp4}", flush=True)
    print(f"File size: {size_mb:.2f} MB", flush=True)

if __name__ == "__main__":
    main()
