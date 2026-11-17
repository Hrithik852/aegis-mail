import os
import sys
import time
import wave
import subprocess
import win32com.client
import imageio_ffmpeg
from playwright.sync_api import sync_playwright

OUTPUT_DIR = os.path.abspath("videos")
os.makedirs(OUTPUT_DIR, exist_ok=True)
RAW_VIDEO_DIR = os.path.join(OUTPUT_DIR, "raw")
os.makedirs(RAW_VIDEO_DIR, exist_ok=True)
AUDIO_DIR = os.path.join(OUTPUT_DIR, "audio")
os.makedirs(AUDIO_DIR, exist_ok=True)

SCENES = [
    {
        "id": "scene_1",
        "tag": "OVERVIEW",
        "title": "Aegis.mail Executive Command Center",
        "subtitle": "High-Craft Obsidian Glass UI • Built with Gemini 2.5 Flash",
        "narration": (
            "Welcome to Aegis dot mail, an intelligent email triage and delegation platform designed "
            "to eliminate executive inbox overload. Built with a responsive Obsidian glass design, "
            "Aegis unites Personal Assistants and executives into a seamless, high-velocity workflow."
        ),
        "run": "run_scene_1"
    },
    {
        "id": "scene_2",
        "tag": "PANE 1 & 2",
        "title": "Reply Responsibility Queues & Live Feed",
        "subtitle": "AI isolates PA workflows from true executive bottlenecks",
        "narration": (
            "The Assistant Command Center is organized into a three-pane architecture. "
            "On the left, incoming emails are automatically sorted by Gemini into reply responsibility queues: "
            "PA to Reply for operational correspondence, Client to Reply for executive sign-offs, "
            "Needs Review for sensitive discussions, and No Reply Needed for receipts and notifications."
        ),
        "run": "run_scene_2"
    },
    {
        "id": "scene_3",
        "tag": "METRICS & CALENDAR",
        "title": "Extracted Calendar Events & Live KPI Metrics",
        "subtitle": "AI extracts meeting dates, times, and conference links",
        "narration": (
            "Across the top, real-time KPI metric pills provide instant visibility into workload. "
            "Clicking on Meetings reveals the AI Calendar extraction panel, which automatically "
            "parses dates, times, and video links from conversation bodies with zero manual data entry."
        ),
        "run": "run_scene_3"
    },
    {
        "id": "scene_4",
        "tag": "PANE 3: TELEMETRY",
        "title": "Thread Inspector & Executive Bottlenecks",
        "subtitle": "Transparent AI reasoning, confidence meters, and urgency scoring",
        "narration": (
            "Selecting an email opens the Thread Inspector on the right. The AI Telemetry panel reveals "
            "Gemini's triage reasoning, a confidence meter, urgency ratings, and an amber Executive "
            "Bottleneck callout that explains exactly why the client's direct decision is required."
        ),
        "run": "run_scene_4"
    },
    {
        "id": "scene_5",
        "tag": "AI COMPOSER",
        "title": "Context-Aware AI Reply Composer",
        "subtitle": "Multi-tone executive drafting with 1-click execution",
        "narration": (
            "At the base of the inspector is the AI Reply Composer. Assistants can select pre-tuned tones, "
            "such as Concise Executive or Warm and Diplomatic, enter custom directions, and generate "
            "instant, high-fidelity draft replies that can be reviewed and dispatched immediately."
        ),
        "run": "run_scene_5"
    },
    {
        "id": "scene_6",
        "tag": "LIVE SIMULATOR",
        "title": "Live Incoming Email Ingestion & Triage",
        "subtitle": "Demonstrates real-time Gemini parsing and live UI updates",
        "narration": (
            "Aegis features a live Email Simulator to demonstrate real-time email ingestion. "
            "Selecting a preset scenario, such as a Series B Term Sheet, sends the payload through "
            "the live Gemini triage pipeline, instantly categorizing and surfacing the thread."
        ),
        "run": "run_scene_6"
    },
    {
        "id": "scene_7",
        "tag": "COPILOT Q&A",
        "title": "Ask AI Copilot — Natural Language Inbox Q&A",
        "subtitle": "Synthesizes cross-thread intelligence with clickable citations",
        "narration": (
            "Pressing Command-K or clicking Ask AI opens the conversational Copilot. "
            "Assistants can ask complex queries across the entire inbox. Gemini synthesizes actionable "
            "answers with clickable cited thread badges that navigate directly to the source email."
        ),
        "run": "run_scene_7"
    },
    {
        "id": "scene_8",
        "tag": "EXECUTIVE PORTAL",
        "title": "Minimalist Client Portal & 1-Click Delegation",
        "subtitle": "Zero distraction executive briefing with decision cards",
        "narration": (
            "Switching to the Executive View reveals the distraction-free Client Portal. "
            "Executives are only presented with decisions that strictly require their sign-off. "
            "With one click, an executive can resolve a thread or delegate it back to their assistant with instructions."
        ),
        "run": "run_scene_8"
    },
    {
        "id": "scene_9",
        "tag": "FEEDBACK LOOP",
        "title": "Bi-Directional Delegation Loop Closed",
        "subtitle": "Executive instructions directly guide the assistant's AI composer",
        "narration": (
            "Returning to the Assistant View, the delegated thread now displays the executive's guidance "
            "on the timeline, and an amber alert banner in the AI composer automatically shapes the "
            "subsequent draft, completing the bi-directional delegation loop without friction."
        ),
        "run": "run_scene_9"
    },
    {
        "id": "scene_10",
        "tag": "SUMMARY",
        "title": "Production-Ready Executive Email Superpowers",
        "subtitle": "Aegis.mail — Built for high-leverage teams and rapid execution",
        "narration": (
            "Aegis dot mail removes the cognitive burden of email management for both assistants "
            "and executives. The application is completely live, fully tested, and ready for deployment."
        ),
        "run": "run_scene_10"
    }
]

def generate_speech(text, out_path):
    v = win32com.client.Dispatch('SAPI.SpVoice')
    for voice in v.GetVoices():
        if 'Zira' in voice.GetDescription():
            v.Voice = voice
            break
    v.Rate = 0
    fs = win32com.client.Dispatch('SAPI.SpFileStream')
    fs.Open(out_path, 3)
    v.AudioOutputStream = fs
    v.Speak(text)
    fs.Close()

def get_wav_duration(path):
    with wave.open(path, 'rb') as wf:
        return wf.getnframes() / float(wf.getframerate())

def create_silence_frames(duration_sec, framerate=22050, nchannels=1, sampwidth=2):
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

# Scene runner functions
def run_scene_1(page, duration):
    # Landing page -> Launch Demo Workspace
    time.sleep(1.0)
    launch_btn = page.query_selector('text=Launch Instant Demo Workspace')
    if launch_btn:
        launch_btn.click()
        page.wait_for_timeout(2000)
    # Remain in overview
    remaining = max(1.0, duration - 3.0)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_2(page, duration):
    # Click through sidebar queues
    step_time = duration / 5.0
    for name in ['PA to Reply', 'Client to Reply', 'Needs Review', 'No Reply Needed', 'All Inbox']:
        btn = page.query_selector(f'button:has-text("{name}")')
        if btn:
            btn.click()
        page.wait_for_timeout(int(step_time * 1000))

def run_scene_3(page, duration):
    # Click Upcoming Meetings popover
    meetings_btn = page.query_selector('button:has-text("Meetings:")')
    if meetings_btn:
        meetings_btn.click()
        page.wait_for_timeout(int((duration * 0.5) * 1000))
        meetings_btn.click()
    
    # Toggle Unread filter
    unread_btn = page.query_selector('button:has-text("Unread Only")')
    if unread_btn:
        unread_btn.click()
        page.wait_for_timeout(int((duration * 0.25) * 1000))
        unread_btn.click()
    page.wait_for_timeout(int((duration * 0.25) * 1000))

def run_scene_4(page, duration):
    # Select first or second thread
    threads = page.query_selector_all('div.cursor-pointer')
    if len(threads) > 1:
        threads[1].click()
    page.wait_for_timeout(1000)
    if len(threads) > 0:
        threads[0].click()
    # Scroll message timeline
    page.evaluate("document.querySelector('div.overflow-y-auto')?.scrollBy(0, 150)")
    page.wait_for_timeout(int((duration - 2.0) * 1000))

def run_scene_5(page, duration):
    # Click tone pills in composer
    for tone in ['Concise Executive', 'Warm & Diplomatic', 'Polite Decline', 'Confirm Scheduling']:
        btn = page.query_selector(f'button:has-text("{tone}")')
        if btn:
            btn.click()
            page.wait_for_timeout(800)
    
    # Type custom instruction
    input_elem = page.query_selector('input[placeholder*="Optional tone directions"]')
    if input_elem:
        input_elem.fill('Confirm receipt and request availability for Thursday.')
        page.wait_for_timeout(1000)
    
    remaining = max(1.0, duration - 4.5)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_6(page, duration):
    # Open Simulate Email Modal
    sim_btn = page.query_selector('button:has-text("Simulate Email")')
    if sim_btn:
        sim_btn.click()
        page.wait_for_timeout(1500)
        # Click scenario button
        scenario_btn = page.query_selector('button:has-text("Urgent Series B Term Sheet")')
        if scenario_btn:
            scenario_btn.click()
            page.wait_for_timeout(1000)
        # Close modal
        close_btn = page.query_selector('button[aria-label="Close modal"]')
        if close_btn:
            close_btn.click()
    remaining = max(1.0, duration - 3.5)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_7(page, duration):
    # Open Ask AI Drawer
    ai_btn = page.query_selector('button:has-text("Ask AI")')
    if ai_btn:
        ai_btn.click()
        page.wait_for_timeout(2000)
        # Click a sample question
        sample_btn = page.query_selector('button:has-text("What urgent decisions does Alex need to make?")')
        if sample_btn:
            sample_btn.click()
            page.wait_for_timeout(int((duration * 0.5) * 1000))
        # Close drawer
        close_btn = page.query_selector('button[aria-label="Close Ask AI Drawer"]')
        if close_btn:
            close_btn.click()
    remaining = max(1.0, duration * 0.4)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_8(page, duration):
    # Switch to Executive View
    exec_btn = page.query_selector('button:has-text("Executive View")')
    if exec_btn:
        exec_btn.click()
        page.wait_for_timeout(2500)
    
    # Click Delegate to Assistant button on first decision card
    delegate_btn = page.query_selector('button:has-text("Delegate to Assistant")')
    if delegate_btn:
        delegate_btn.click()
        page.wait_for_timeout(1000)
        # Click quick chip
        chip = page.query_selector('button:has-text("Approve & confirm time")')
        if chip:
            chip.click()
            page.wait_for_timeout(800)
    remaining = max(1.0, duration - 4.5)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_9(page, duration):
    # Switch back to Assistant View
    asst_btn = page.query_selector('button:has-text("Assistant View")')
    if asst_btn:
        asst_btn.click()
        page.wait_for_timeout(2500)
    
    # Click client to reply queue
    btn = page.query_selector('button:has-text("Client to Reply")')
    if btn:
        btn.click()
        page.wait_for_timeout(1000)
    
    remaining = max(1.0, duration - 3.5)
    page.wait_for_timeout(int(remaining * 1000))

def run_scene_10(page, duration):
    # Return to All Inbox overview
    btn = page.query_selector('button:has-text("All Inbox")')
    if btn:
        btn.click()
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
    print("=== Step 1: Generating Audio Narration Tracks ===", flush=True)
    audio_files = []
    durations = []
    
    for idx, scene in enumerate(SCENES):
        out_wav = os.path.join(AUDIO_DIR, f"{scene['id']}.wav")
        print(f"Generating voice for {scene['id']}...", flush=True)
        generate_speech(scene["narration"], out_wav)
        dur = get_wav_duration(out_wav)
        durations.append(dur)
        audio_files.append(out_wav)
        print(f"  -> Duration: {dur:.2f}s", flush=True)
    
    total_audio_time = sum(durations) + len(durations) * 1.5
    print(f"Total narration duration: {total_audio_time:.2f}s (~{total_audio_time/60:.1f} min)", flush=True)

    print("\n=== Step 2: Stitching Combined Narration Audio ===", flush=True)
    master_wav = os.path.join(OUTPUT_DIR, "master_narration.wav")
    with wave.open(master_wav, 'wb') as out_f:
        # read params from first audio
        with wave.open(audio_files[0], 'rb') as first_f:
            out_f.setparams(first_f.getparams())
            framerate = first_f.getframerate()
            nchannels = first_f.getnchannels()
            sampwidth = first_f.getsampwidth()
        
        for idx, wav_path in enumerate(audio_files):
            with wave.open(wav_path, 'rb') as in_f:
                out_f.writeframes(in_f.readframes(in_f.getnframes()))
            # add 1.5s silence gap between scenes
            gap = create_silence_frames(1.5, framerate, nchannels, sampwidth)
            out_f.writeframes(gap)
    
    print(f"Master narration audio created: {master_wav}", flush=True)

    print("\n=== Step 3: Recording Browser Walkthrough with Playwright ===", flush=True)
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
        
        for idx, scene in enumerate(SCENES):
            scene_dur = durations[idx] + 1.5
            print(f"Executing {scene['id']}: '{scene['title']}' ({scene_dur:.1f}s)...", flush=True)
            update_hud(page, idx, scene)
            runner_fn = RUNNERS[scene["run"]]
            runner_fn(page, scene_dur)
            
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
