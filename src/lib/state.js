'use strict';

/* ───────────────────────── state ───────────────────────── */
const MAX = 8, NAME_MAX = 16, STORE = 'snowman-party.v1';
const HATS = ['top', 'beanie', 'santa', 'bucket', 'bowler'];
const HAT_COLORS = ['#3b3f73', '#7a3b69', '#2e6f77', '#b3503c', '#4b6b3c'];
const SCARVES = ['#e4483f', '#f2a53a', '#2fa57c', '#3f7de0', '#9a5bd6', '#e3609d', '#1f9fb5', '#d9692b'];

const HAIR = ['#4a2f27', '#2b2230', '#8a4b2a', '#c98a3c', '#a8452f'];

let snowmen = [];          // the party, in slot order
let leaving = [];          // melting away
let shake = null;          // the handshake in progress
let T = 0;                 // animation clock in seconds
let nextId = 1;
let W = 0, H = 0, DPR = 1;
