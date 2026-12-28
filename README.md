# Snowman Party ⛄

A cute animated winter web app. Build snowmen, call their names, and count down to the New Year together.

**[Play it here](https://msr-07.github.io/snowman-party/)** on a laptop or phone. There is nothing to install.

![Six snowmen in party hats on a snowy night, with colorful lights on the pine trees](screenshot.jpg)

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

## Run it on your computer

Download `index.html` and double-click it. It works without the internet, although voice calling may need a connection in some browsers.

## How it is made

One file of plain HTML, CSS and JavaScript, with no libraries and no build step. Everything you see is drawn with code on canvas.

- Your snowmen are saved in your own browser (localStorage). Everyone who opens the link starts their own party.
- The app respects the "reduce motion" setting on your device.
