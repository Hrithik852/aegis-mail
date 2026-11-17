import os
import sys
import time
import math
import wave
import shutil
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

# High-naturalness Multilingual Neural Voice
VOICE = "en-US-BrianMultilingualNeural"
RATE = "+10%"

CURSOR_INIT_JS = """
window.__initFakeCursor = function() {
    if (document.getElementById('fake-cursor')) return;
    
    const style = document.createElement('style');
    style.id = 'cursor-style';
    style.innerHTML = `
        @keyframes cursor-click-wave {
            0% { transform: scale(0.6); opacity: 0.95; }
            100% { transform: scale(2.6); opacity: 0; }
        }
        .cursor-animating {
            animation: cursor-click-wave 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards;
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

    def move_to(self, target_x, target_y, duration=0.28, steps=14):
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
        time.sleep(0.10)
        self.page.mouse.click(target_x, target_y)
        time.sleep(0.12)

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

    def hover_element(self, selector, duration=0.28):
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
        "tag": "GATEWAY",
        "title": "Obsidian Gateway Landing Page",
        "subtitle": "Instant AI triage telemetry • 1-Click pre-seeded sandbox",
        "narration": (
            "Welcome to Aegis dot mail. High-growth founders receive hundreds of emails daily, "
            "but only a fraction require their direct decision. Aegis splits inbox triage right at the gateway. "
            "On the left, live telemetry demonstrates automated routing: high-stakes governance is isolated for the executive, "
            "while routine scheduling is assigned to the personal assistant. "
            "With one click, we can launch an instant pre-seeded sandbox without signing up. Let us step inside."
        ),
        "run": "run_scene_1"
    },
    {
        "id": "scene_2",
        "tag": "AI QUEUES",
        "title": "Assistant Command Center",
        "subtitle": "Automated separation of operational workflows vs. executive bottlenecks",
        "narration": (
            "We enter the Assistant Command Center. On the left, incoming mail is segregated into four responsibility queues: "
            "routine operations flow to PA to Reply, true bottlenecks route to Client to Reply, "
            "ambiguous tone lands in Needs Review, and automated notices rest in No Reply Needed."
        ),
        "run": "run_scene_2"
    },
    {
        "id": "scene_3",
        "tag": "TELEMETRY & CALENDAR",
        "title": "Workload Telemetry & Calendar Detection",
        "subtitle": "Real-time KPIs, meeting extraction, and amber bottleneck callouts",
        "narration": (
            "In the middle feed, single-line telemetry pills track real-time workload. "
            "Clicking Meetings reveals appointments and video call links extracted directly from conversation text. "
            "Selecting a thread surfaces Gemini's complete triage telemetry, confidence score, and an amber bottleneck callout."
        ),
        "run": "run_scene_3"
    },
    {
        "id": "scene_4",
        "tag": "AI DRAFTING",
        "title": "Multi-Tone AI Reply Composer & Copilot",
        "subtitle": "Pre-tuned executive drafting and natural language inbox Q&A",
        "narration": (
            "Beneath the timeline, the AI Reply Composer generates tailored drafts in seconds using pre-tuned presets "
            "like Warm and Diplomatic or Concise Executive. Plus, the Ask AI copilot allows assistants "
            "to query the entire inbox in natural language with clickable thread citations."
        ),
        "run": "run_scene_4"
    },
    {
        "id": "scene_5",
        "tag": "EXECUTIVE PORTAL",
        "title": "Minimalist Executive Client Portal",
        "subtitle": "Zero-clutter executive briefing surfacing only true bottlenecks",
        "narration": (
            "Now, let us switch to the Executive Client Portal. When the CEO logs in, clutter disappears. "
            "The executive briefing header confirms routine correspondence is handled by the assistant, "
            "surfacing only critical items that strictly require executive sign-off."
        ),
        "run": "run_scene_5"
    },
    {
        "id": "scene_6",
        "tag": "DELEGATION FLOW",
        "title": "Executive Decision Cards & 1-Click Handoff",
        "subtitle": "Clear AI summaries, proposed times, and quick direction chips",
        "narration": (
            "Each bottleneck appears as a clear decision card with an AI executive summary. "
            "Instead of writing long emails, the executive can resolve the issue immediately, "
            "or delegate it back with quick direction chips like Approve and confirm time."
        ),
        "run": "run_scene_6"
    },
    {
        "id": "scene_7",
        "tag": "FEEDBACK LOOP",
        "title": "Executive Email Superpowers",
        "subtitle": "Bi-directional delegation loop closed seamlessly",
        "narration": (
            "Back in the Assistant View, the feedback loop closes seamlessly. "
            "The executive's instructions appear on the timeline, and the AI composer automatically "
            "incorporates that guidance into the response. Aegis dot mail eliminates executive inbox fatigue "
            "while empowering personal assistants."
        ),
        "run": "run_scene_7"
    }
]

async def generate_speech_async(text, out_mp3):
    communicate = edge_tts.Communicate(text, VOICE, rate=RATE)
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
    let hud = document.getElementById('demo-hud');
    if (!hud) {{
        hud = document.createElement('div');
        hud.id = 'demo-hud';
        hud.style.position = 'fixed';
        hud.style.top = '18px';
        hud.style.left = '50%';
        hud.style.transform = 'translateX(-50%)';
        hud.style.zIndex = '9999999';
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
        hud.style.transition = 'all 0.2s ease';
        document.body.appendChild(hud);
    }}
    hud.innerHTML = `
        <div style="display:flex; align-items:center; gap:6px; background:rgba(99, 102, 241, 0.2); border:1px solid rgba(99, 102, 241, 0.45); padding:3px 10px; border-radius:9999px; font-size:11px; font-weight:700; color:#c7d2fe; font-family:'JetBrains Mono', monospace; letter-spacing:0.04em;">
            <span style="width:7px; height:7px; border-radius:50%; background:#818cf8; box-shadow:0 0 8px #818cf8; display:inline-block;"></span>
            {scene['tag']} • {scene_idx + 1}/7
        </div>
        <div style="display:flex; flex-direction:column; gap:1px;">
            <div style="font-size:13px; font-weight:600; color:#ffffff; line-height:1.2;">{scene['title']}</div>
            <div style="font-size:11px; color:#a1a1aa; line-height:1.2;">{scene['subtitle']}</div>
        </div>
    `;
    """
    page.evaluate(script)

# Detailed, natural scene actions
def run_scene_1(page, cursor, duration):
    cursor.init()
    # 1. Hover over the hero headline (0 - 4s)
    cursor.move_to(500, 360, duration=0.45)
    page.wait_for_timeout(3500)
    
    # 2. Glide down to Sarah Chen's Sequoia live preview card and hover on Executive Decision badge (4 - 11s)
    sarah = page.query_selector('text=Sarah Chen')
    if sarah:
        box = sarah.bounding_box()
        cursor.move_to(box['x'] + 80, box['y'] + 10, duration=0.4)
    else:
        cursor.move_to(450, 570, duration=0.4)
    page.wait_for_timeout(5500)

    # 3. Glide down to Marcus Vance live preview card and hover on PA Action badge (11 - 17s)
    marcus = page.query_selector('text=Marcus Vance')
    if marcus:
        box = marcus.bounding_box()
        cursor.move_to(box['x'] + 80, box['y'] + 10, duration=0.35)
    else:
        cursor.move_to(450, 700, duration=0.35)
    page.wait_for_timeout(5000)

    # 4. Glide over to the Instant Demo Button in the right column (17 - 21s)
    demo_btn = page.query_selector('button:has-text("Launch Instant Demo Workspace")')
    if demo_btn:
        box = demo_btn.bounding_box()
        cursor.move_to(box['x'] + box['width']/2, box['y'] + box['height']/2, duration=0.45)
        page.wait_for_timeout(1800)
        cursor.click_at(box['x'] + box['width']/2, box['y'] + box['height']/2)
    else:
        cursor.click_element('text=Launch Instant Demo Workspace')
    
    # 5. Wait for transition to dashboard (21 - 27s)
    try:
        page.wait_for_url('**/dashboard', timeout=6000)
    except:
        page.wait_for_timeout(2500)
        
    cursor.init()
    cursor.move_to(550, 320, duration=0.35)
    page.wait_for_timeout(2000)

def run_scene_2(page, cursor, duration):
    cursor.init()
    queues = ['PA to Reply', 'Client to Reply', 'Needs Review', 'All Inbox']
    step_time = max(1.5, (duration - 1.0) / len(queues))
    for name in queues:
        cursor.click_element(f'button:has-text("{name}")')
        page.wait_for_timeout(int(step_time * 1000))

def run_scene_3(page, cursor, duration):
    cursor.init()
    # Click Meetings button to open downward popover
    cursor.click_element('button:has-text("Meetings")')
    page.wait_for_timeout(int(duration * 0.3 * 1000))
    # Hover over extracted meeting
    cursor.move_to(650, 180, duration=0.3)
    page.wait_for_timeout(int(duration * 0.25 * 1000))
    # Close Meetings popover
    cursor.click_element('button:has-text("Meetings")')
    page.wait_for_timeout(500)
    # Select first thread in list
    cursor.click_element('div.cursor-pointer')
    page.wait_for_timeout(600)
    # Hover over Confidence Meter and amber bottleneck callout
    cursor.move_to(1100, 150, duration=0.3)
    page.wait_for_timeout(700)
    cursor.move_to(1100, 260, duration=0.3)
    page.wait_for_timeout(800)

def run_scene_4(page, cursor, duration):
    cursor.init()
    # Scroll timeline to show conversation history
    page.evaluate("document.querySelector('div.overflow-y-auto')?.scrollBy({top: 200, behavior: 'smooth'})")
    page.wait_for_timeout(800)
    # Click tone pills
    cursor.click_element('button:has-text("Warm & Diplomatic")')
    page.wait_for_timeout(1000)
    cursor.click_element('button:has-text("Concise Executive")')
    page.wait_for_timeout(1000)
    # Open Ask AI Copilot drawer
    cursor.click_element('button:has-text("Ask AI")')
    page.wait_for_timeout(int(duration * 0.35 * 1000))
    # Close Ask AI drawer
    close_btn = page.query_selector('button[aria-label="Close Ask AI Drawer"]')
    if close_btn:
        cursor.click_element('button[aria-label="Close Ask AI Drawer"]')
    else:
        cursor.click_at(960, 540)
    page.wait_for_timeout(800)

def run_scene_5(page, cursor, duration):
    cursor.init()
    # Switch role to Executive View
    cursor.click_element('button:has-text("Executive View")')
    page.wait_for_timeout(2200)
    # Hover over Executive Briefing header and high-leverage counters
    cursor.move_to(800, 180, duration=0.4)
    page.wait_for_timeout(1800)
    cursor.move_to(950, 230, duration=0.4)
    page.wait_for_timeout(int(duration * 0.4 * 1000))

def run_scene_6(page, cursor, duration):
    cursor.init()
    # Scroll down to decision card
    page.evaluate("window.scrollBy({top: 140, behavior: 'smooth'})")
    page.wait_for_timeout(800)
    # Highlight the amber bottleneck reason
    cursor.move_to(700, 360, duration=0.4)
    page.wait_for_timeout(1500)
    # Click Delegate to Assistant button
    delegate_btn = page.query_selector('button:has-text("Delegate to Assistant")')
    if delegate_btn:
        cursor.click_element('button:has-text("Delegate to Assistant")')
        page.wait_for_timeout(1200)
        # Click quick direction chip
        chip = page.query_selector('button:has-text("Approve & confirm time")')
        if chip:
            cursor.click_element('button:has-text("Approve & confirm time")')
            page.wait_for_timeout(1000)
        # Click Hand Off to Assistant button
        submit_btn = page.query_selector('button:has-text("Hand Off to PA")') or page.query_selector('button:has-text("Hand Off to Assistant")')
        if submit_btn:
            cursor.click_element('button:has-text("Hand Off to PA")') or cursor.click_element('button:has-text("Hand Off to Assistant")')
    page.wait_for_timeout(1000)

def run_scene_7(page, cursor, duration):
    cursor.init()
    # Switch back to Assistant View
    cursor.click_element('button:has-text("Assistant View")')
    page.wait_for_timeout(2200)
    # Select Client to Reply queue
    cursor.click_element('button:has-text("Client to Reply")')
    page.wait_for_timeout(800)
    # Select the first thread
    cursor.click_element('div.cursor-pointer')
    page.wait_for_timeout(1200)
    # Smooth center glide for outro
    cursor.move_to(960, 540, duration=0.5)
    page.wait_for_timeout(2000)

RUNNERS = {
    "run_scene_1": run_scene_1,
    "run_scene_2": run_scene_2,
    "run_scene_3": run_scene_3,
    "run_scene_4": run_scene_4,
    "run_scene_5": run_scene_5,
    "run_scene_6": run_scene_6,
    "run_scene_7": run_scene_7,
}

def get_live_app_url():
    for url in ['http://localhost:5174', 'http://localhost:5173', 'http://127.0.0.1:5174', 'http://127.0.0.1:5173']:
        try:
            import urllib.request
            with urllib.request.urlopen(url, timeout=1.5) as resp:
                if resp.status == 200:
                    return url
        except Exception:
            continue
    return 'http://localhost:5173'

def main():
    print(f"=== Step 1: Generating 2-Minute Neural Audio ({VOICE}, {RATE}) ===", flush=True)
    wav_files = []
    durations = []

    for idx, scene in enumerate(SCENES):
        out_mp3 = os.path.join(AUDIO_DIR, f"{scene['id']}.mp3")
        out_wav = os.path.join(AUDIO_DIR, f"{scene['id']}.wav")
        print(f"Synthesizing voice for {scene['id']} ({scene['tag']})...", flush=True)
        generate_speech(scene["narration"], out_mp3)
        convert_mp3_to_wav(out_mp3, out_wav)
        dur = get_wav_duration(out_wav)
        durations.append(dur)
        wav_files.append(out_wav)
        print(f"  -> Duration: {dur:.2f}s", flush=True)

    # 0.40s silence gap between scenes
    total_audio_time = sum(durations) + len(durations) * 0.40
    print(f"\nTotal narration duration: {total_audio_time:.2f}s ({total_audio_time/60:.2f} min)", flush=True)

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
            gap = create_silence_frames(0.40, framerate, nchannels, sampwidth)
            out_f.writeframes(gap)

    print(f"Master narration audio created: {master_wav}", flush=True)

    target_app_url = get_live_app_url()
    print(f"\n=== Step 3: Recording Browser Walkthrough at {target_app_url} ===", flush=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True)
        context = browser.new_context(
            record_video_dir=RAW_VIDEO_DIR,
            record_video_size={'width': 1920, 'height': 1080},
            viewport={'width': 1920, 'height': 1080}
        )
        page = context.new_page()
        page.goto(target_app_url)
        page.wait_for_timeout(1500)

        cursor = SmoothCursor(page)
        cursor.init()

        for idx, scene in enumerate(SCENES):
            scene_dur = durations[idx] + 0.40
            print(f"Executing {scene['id']}: '{scene['title']}' ({scene_dur:.1f}s)...", flush=True)
            update_hud(page, idx, scene)
            
            # Guarantee scene runs for the full duration
            t0 = time.time()
            runner_fn = RUNNERS[scene["run"]]
            runner_fn(page, cursor, scene_dur)
            elapsed = time.time() - t0
            rem = scene_dur - elapsed
            if rem > 0:
                page.wait_for_timeout(int(rem * 1000))

        print("Finishing recording...", flush=True)
        page.wait_for_timeout(800)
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
        "-preset", "fast",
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

    # Mirror to frontend/public for instant browser streaming
    public_mp4 = os.path.abspath("frontend/public/Aegis_Mail_Product_Tour.mp4")
    shutil.copyfile(final_mp4, public_mp4)
    print(f"Mirrored streamable video to: {public_mp4}", flush=True)

    size_mb = os.path.getsize(final_mp4) / (1024 * 1024)
    print(f"\n✅ SUCCESS! Video generated at: {final_mp4}", flush=True)
    print(f"File size: {size_mb:.2f} MB", flush=True)

if __name__ == "__main__":
    main()
