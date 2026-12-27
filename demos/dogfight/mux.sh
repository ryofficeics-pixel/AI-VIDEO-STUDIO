#!/bin/sh
# frames + audio -> 1080p60 MP4
cd "$(dirname "$0")/build" && ffmpeg -v error -y -framerate 60 -i frames/f%05d.jpg -i audio.wav -frames:v 3600 \
  -c:v libx264 -preset slow -crf "${CRF:-20}" -pix_fmt yuv420p -c:a aac -b:a 256k -t 60 -movflags +faststart dogfight.mp4
