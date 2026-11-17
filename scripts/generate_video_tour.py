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

# High-naturalness V2 Multilingual Neural Voice
VOICE = "en-US-BrianMultilingualNeural"
RATE = "+14%"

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
            animation: cursor-click-wave 0.28s cubic-bezier(0.16, 1, 0.3, 1) forwards;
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

    def move_to(self, target_x, target_y, duration=0.22, steps=12):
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
        time.sleep(0.08)
        self.page.mouse.click(target_x, target_y)
        time.sleep(0.08)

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

    def hover_element(self, selector, duration=0.2):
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
        "title": "Aegis.mail Command Center",
        "subtitle": "Obsidian Glass UI • Executive Triage Platform",
        "narration": (
            "This is Aegis dot mail: an intelligent command center built to eliminate executive email overload "
            "and give personal assistants superpower triage tools. Let's jump straight in."
        ),
        "run": "run_scene_1"
    },
    {
        "id": "scene_2",
        "tag": "AI QUEUES",
        "title": "Automated Reply Queues",
        "subtitle": "Gemini categorizes PA workflows vs. executive bottlenecks",
        "narration": (
            "Incoming emails are instantly sorted by Gemini into dedicated queues: "
            "PA to Reply for operational correspondence, Client to Reply for executive sign-offs, "
            "and Needs Review for sensitive communications. Notice the clean, de-congested layout."
        ),
        "run": "run_scene_2"
    },
    {
        "id": "scene_3",
        "tag": "METRICS & CALENDAR",
        "title": "Live KPIs & Calendar Extraction",
        "subtitle": "AI detects meeting requests, dates, and call links",
        "narration": (
            "At the top, single-line telemetry pills track workload in real time, "
            "while background triage automatically extracts meeting invitations, dates, and video links with zero manual effort."
        ),
        "run": "run_scene_3"
    },
    {
        "id": "scene_4",
        "tag": "TELEMETRY",
        "title": "Thread Inspector & Bottleneck Reasoning",
        "subtitle": "Transparent AI confidence, urgency, and executive input flags",
        "narration": (
            "Selecting any thread reveals Gemini's reasoning, confidence score, "
            "and this amber callout explaining exactly why executive sign-off is required."
        ),
        "run": "run_scene_4"
    },
    {
        "id": "scene_5",
        "tag": "AI DRAFTING",
        "title": "Multi-Tone AI Drafting & Live Simulator",
        "subtitle": "Pre-tuned tones, instant drafts, and live email injection",
        "narration": (
            "Assistants can generate tailored draft replies in seconds across executive tones, "
            "while our email simulator lets you test live ingestion in real time."
        ),
        "run": "run_scene_5"
    },
    {
        "id": "scene_6",
        "tag": "EXECUTIVE VIEW",
        "title": "Minimalist Client Portal & 1-Click Delegation",
        "subtitle": "Distraction-free executive briefing with instant handoff",
        "narration": (
            "Toggling to the Executive View reveals a distraction-free portal. "
            "CEOs only see high-stakes decisions, and can delegate them back with instructions in one click."
        ),
        "run": "run_scene_6"
    },
    {
        "id": "scene_7",
        "tag": "FEEDBACK LOOP",
        "title": "Executive Email Superpowers",
        "subtitle": "Bi-directional delegation loop closed seamlessly",
        "narration": (
            "Aegis dot mail eliminates executive inbox fatigue while giving personal assistants "
            "superpower triage tools. Thank you for watching."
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

# Snappy, natural scene actions
def run_scene_1(page, cursor, duration):
    cursor.move_to(960, 480, duration=0.3)
    cursor.click_element('text=Launch Instant Demo Workspace')
    page.wait_for_timeout(1500)
    cursor.init()
    cursor.move_to(550, 320, duration=0.3)
    remaining = max(0.5, duration - 2.2)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_2(page, cursor, duration):
    cursor.init()
    queues = ['PA to Reply', 'Client to Reply', 'Needs Review', 'All Inbox']
    step_time = (duration - 0.8) / len(queues)
    for name in queues:
        cursor.click_element(f'button:has-text("{name}")')
        page.wait_for_timeout(int(step_time * 1000))

def run_scene_3(page, cursor, duration):
    cursor.init()
    cursor.click_element('button:has-text("Meetings")')
    page.wait_for_timeout(int(duration * 0.45 * 1000))
    cursor.move_to(650, 180, duration=0.25)
    page.wait_for_timeout(int(duration * 0.25 * 1000))
    cursor.click_element('button:has-text("Meetings")')
    remaining = max(0.4, duration * 0.3)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_4(page, cursor, duration):
    cursor.init()
    cursor.click_element('div.cursor-pointer')
    page.wait_for_timeout(600)
    cursor.move_to(1100, 150, duration=0.3)
    page.wait_for_timeout(800)
    cursor.move_to(1100, 260, duration=0.3)
    page.wait_for_timeout(int(duration * 0.4 * 1000))
    page.evaluate("document.querySelector('div.overflow-y-auto')?.scrollBy({top: 160, behavior: 'smooth'})")
    remaining = max(0.5, duration * 0.2)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_5(page, cursor, duration):
    cursor.init()
    page.evaluate("document.querySelector('div.overflow-y-auto')?.scrollBy({top: 260, behavior: 'smooth'})")
    page.wait_for_timeout(400)
    cursor.click_element('button:has-text("Warm & Diplomatic")')
    page.wait_for_timeout(600)
    cursor.click_element('button:has-text("Concise Executive")')
    page.wait_for_timeout(600)
    # Quick simulation modal trigger
    cursor.click_element('button:has-text("Simulate Email")')
    page.wait_for_timeout(1000)
    cursor.click_element('button:has-text("Urgent Series B Term Sheet")')
    page.wait_for_timeout(800)
    close_btn = page.query_selector('button[aria-label="Close modal"]')
    if close_btn:
        cursor.click_element('button[aria-label="Close modal"]')
    remaining = max(0.4, duration - 4.5)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_6(page, cursor, duration):
    cursor.init()
    cursor.click_element('button:has-text("Executive View")')
    page.wait_for_timeout(1500)
    cursor.move_to(800, 180, duration=0.3)
    page.wait_for_timeout(800)
    delegate_btn = page.query_selector('button:has-text("Delegate to Assistant")')
    if delegate_btn:
        cursor.click_element('button:has-text("Delegate to Assistant")')
        page.wait_for_timeout(800)
        chip = page.query_selector('button:has-text("Approve & confirm time")')
        if chip:
            cursor.click_element('button:has-text("Approve & confirm time")')
            page.wait_for_timeout(600)
    remaining = max(0.4, duration - 4.5)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_7(page, cursor, duration):
    cursor.init()
    cursor.click_element('button:has-text("Assistant View")')
    page.wait_for_timeout(1200)
    cursor.click_element('button:has-text("Client to Reply")')
    page.wait_for_timeout(600)
    cursor.click_element('div.cursor-pointer')
    page.wait_for_timeout(600)
    cursor.move_to(960, 540, duration=0.4)
    remaining = max(0.4, duration - 3.2)
    page.wait_for_timeout(int(remaining * 1000))

RUNNERS = {
    "run_scene_1": run_scene_1,
    "run_scene_2": run_scene_2,
    "run_scene_3": run_scene_3,
    "run_scene_4": run_scene_4,
    "run_scene_5": run_scene_5,
    "run_scene_6": run_scene_6,
    "run_scene_7": run_scene_7,
}

def main():
    print(f"=== Step 1: Generating Punchy Neural Audio ({VOICE}, {RATE}) ===", flush=True)
    wav_files = []
    durations = []
    
    for idx, scene in enumerate(SCENES):
        out_mp3 = os.path.join(AUDIO_DIR, f"{scene['id']}.mp3")
        out_wav = os.path.join(AUDIO_DIR, f"{scene['id']}.wav")
        print(f"Synthesizing voice for {scene['id']}...", flush=True)
        generate_speech(scene["narration"], out_mp3)
        convert_mp3_to_wav(out_mp3, out_wav)
        dur = get_wav_duration(out_wav)
        durations.append(dur)
        wav_files.append(out_wav)
        print(f"  -> Duration: {dur:.2f}s", flush=True)
    
    # Snappy 0.4s gap between scenes
    total_audio_time = sum(durations) + len(durations) * 0.4
    print(f"Total narration duration: {total_audio_time:.2f}s (~{total_audio_time/60:.1f} min)", flush=True)

    print("\n=== Step 2: Stitching Snappy Master Track ===", flush=True)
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
            # Snappy 0.4s silence gap
            gap = create_silence_frames(0.4, framerate, nchannels, sampwidth)
            out_f.writeframes(gap)
    
    print(f"Master narration audio created: {master_wav}", flush=True)

    print("\n=== Step 3: Snappy Browser Recording with Smooth Cursor ===", flush=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', headless=True)
        context = browser.new_context(
            record_video_dir=RAW_VIDEO_DIR,
            record_video_size={'width': 1920, 'height': 1080},
            viewport={'width': 1920, 'height': 1080}
        )
        page = context.new_page()
        page.goto('http://localhost:5173')
        page.wait_for_timeout(1000)
        
        cursor = SmoothCursor(page)
        cursor.init()
        
        for idx, scene in enumerate(SCENES):
            scene_dur = durations[idx] + 0.4
            print(f"Executing {scene['id']}: '{scene['title']}' ({scene_dur:.1f}s)...", flush=True)
            update_hud(page, idx, scene)
            runner_fn = RUNNERS[scene["run"]]
            runner_fn(page, cursor, scene_dur)
            
        print("Finishing recording...", flush=True)
        page.wait_for_timeout(500)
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
        
    size_mb = os.path.getsize(final_mp4) / (1024 * 1024)
    print(f"\n✅ SUCCESS! Video generated at: {final_mp4}", flush=True)
    print(f"File size: {size_mb:.2f} MB", flush=True)

if __name__ == "__main__":
    main()
