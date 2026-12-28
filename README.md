# Snowman Party ⛄

**Build snowmen, call them by name, and count down to New Year together.** It all runs in your browser, with plain HTML, CSS and JavaScript and no libraries.

### [▶ Play it now](https://msr-07.github.io/snowman-party/)

Works on laptops and phones. There is nothing to install.

[![A new snowman rolls together, two snowmen shake hands, then the countdown ends in fireworks](public/demo.webp)](https://msr-07.github.io/snowman-party/)

## What you can do

- **Add a snowman:** type a name, and it rolls together from three snowballs with its own hat, scarf and name sign.
- **Roll one by hand:** move your mouse or finger over the snow to grow each ball, then drag and stack them. The snowman asks for its name when it is finished.
- **Choose a look:** the app guesses Man, Woman or Classic from the name, and you can always change it.
- **Call a name:** the snowman jumps, waves and says hi. Type two names, like "Ali and Sara", and they shake hands. Type "Everyone" and they all wave.
- **Use your voice:** press the microphone button and say a name. Where the browser has no speech service, as in WeChat and Baidu, use the microphone on your keyboard and the app calls the name for you.
- **They talk back:** a snowman you call says "Hi, I'm Ali!" out loud, using your device's own voices. Turn all sounds off in the settings button.
- **Rename or remove:** click any snowman.

There is room for 8 snowmen.

## New Year

The countdown always runs to the next January 1 in your own time zone. On December 31 the trees light up and the snowmen put on party hats. Midnight brings fireworks and confetti, and the party lasts all through January 1. Bells count down the last ten seconds, and the fireworks whistle, boom and crackle.

To see it early, open the settings button at the top right and choose **Preview last 15 seconds**.

![Six snowmen in party hats on a snowy night, with colorful lights on the pine trees](public/screenshot.jpg)

## Run it on your computer

1. Click the green **Code** button, then **Download ZIP**, and unzip it.
2. Double-click `index.html`.

Keep the `src` folder next to `index.html`. It works without the internet, although voice calling may need a connection in some browsers.

## Project structure

```text
snowman-party/
├── index.html              the page
├── public/                 pictures for this README and link previews
└── src/
    ├── app/                start-up, animation loop and global styles
    ├── components/
    │   ├── scene/          sky, trees, snow, fireworks and layout
    │   ├── snowman/        how a snowman moves and is drawn
    │   └── ui/             forms, hand-building, calling, voice, settings
    ├── lib/                names, looks, saving and the New Year clock
    │   └── audio/          bells, fireworks and snowman voices
    └── styles/             CSS for each part of the page
```

The scripts are listed in order at the bottom of `index.html`. If you add a file, add it there too.

## How it is made

Plain HTML, CSS and JavaScript, with no libraries and no build step. Everything you see is drawn with code on canvas, and the bells and fireworks are made with code too, so the app loads no image or sound files.

- Your snowmen are saved in your own browser (localStorage). Everyone who opens the link starts their own party.
- The app respects the "reduce motion" setting on your device.

## Join in

Found a bug, or have an idea for a new hat or dance? [Open an issue](https://github.com/MSR-07/snowman-party/issues).

If it made you smile, a ⭐ helps other people find it.
