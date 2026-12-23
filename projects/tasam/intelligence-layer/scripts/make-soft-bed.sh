#!/bin/sh
# Softer explainer bed/hits for headphones (user: background too strong in the second half).
# Cuts the sub-bass rumble under 45 Hz, lowers the 45-110 Hz body and the overall level.
set -e
cd "$(dirname "$0")/../public/sfx"
ffmpeg -v error -y -i bed-long.wav -af "highpass=f=45:poles=2,highpass=f=45:poles=2,lowshelf=f=110:g=-6,volume=-7dB" bed-soft.wav
ffmpeg -v error -y -i impact.wav -af "highpass=f=50:poles=2,lowshelf=f=110:g=-5,volume=-6dB" impact-soft.wav
ffmpeg -v error -y -i endhit.wav -af "highpass=f=45:poles=2,lowshelf=f=110:g=-6,volume=-7dB" endhit-soft.wav
for i in 1 2 3 4 5 6; do ffmpeg -v error -y -i sonar$i.wav -af "highpass=f=38:poles=2,volume=-4dB" sonar$i-soft.wav; done
