# Check The Pit like an iPhone

Runs 33 checks in WebKit as an iPhone 15 against the live app (or PIT_URL):

    cd /private/tmp/claude-501/s/827956376392/scratchpad/pwtest  # any folder with playwright installed
    node ~/Documents/github-repos/seth-build/tests/check-on-iphone.mjs

Needs `npm i playwright && npx playwright install webkit` once.
