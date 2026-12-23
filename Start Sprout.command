#!/bin/sh
printf '\033[8;28;72t'
cd "$(dirname "$0")" && exec python3 island.py Sprout
