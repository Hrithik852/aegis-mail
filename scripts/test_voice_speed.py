import asyncio, edge_tts, os

async def main():
    text = "Aegis.mail is an AI-powered command center built to eliminate executive email overload. Let us take a quick look."
    await edge_tts.Communicate(text, 'en-US-AndrewMultilingualNeural', rate='+12%').save('andrew.mp3')
    await edge_tts.Communicate(text, 'en-US-BrianMultilingualNeural', rate='+12%').save('brian.mp3')
    print('Andrew size:', os.path.getsize('andrew.mp3'), 'Brian size:', os.path.getsize('brian.mp3'))
    os.remove('andrew.mp3')
    os.remove('brian.mp3')

if __name__ == '__main__':
    asyncio.run(main())
