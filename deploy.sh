#!/bin/sh
# Salin situs ke web root nginx. Folder lain di web root (igtmp, status, files) tidak disentuh.
set -e
cd "$(dirname "$0")"
install -m 644 index.html /var/www/andriarezki.tech/index.html
install -m 644 andria-malam.jpg /var/www/andriarezki.tech/andria-malam.jpg
install -d /var/www/andriarezki.tech/privacy
install -m 644 privacy/index.html /var/www/andriarezki.tech/privacy/index.html
install -d /var/www/andriarezki.tech/jasa
install -m 644 jasa/index.html /var/www/andriarezki.tech/jasa/index.html
install -d /var/www/andriarezki.tech/belajar
install -m 644 belajar/index.html /var/www/andriarezki.tech/belajar/index.html
install -d /var/www/andriarezki.tech/belajar/img
install -m 644 belajar/img/* /var/www/andriarezki.tech/belajar/img/
install -d /var/www/andriarezki.tech/etalase/thumbs
install -m 644 etalase/index.html /var/www/andriarezki.tech/etalase/index.html
install -m 644 etalase/thumbs/*.png /var/www/andriarezki.tech/etalase/thumbs/
install -d /var/www/andriarezki.tech/mulai
install -m 644 mulai/index.html /var/www/andriarezki.tech/mulai/index.html
install -d /var/www/andriarezki.tech/tagger
install -m 644 tagger/index.html /var/www/andriarezki.tech/tagger/index.html
install -d /var/www/andriarezki.tech/demo/shared /var/www/andriarezki.tech/demo/pos /var/www/andriarezki.tech/demo/fleet
install -m 644 demo/shared/* /var/www/andriarezki.tech/demo/shared/
install -m 644 demo/pos/* /var/www/andriarezki.tech/demo/pos/
install -m 644 demo/fleet/* /var/www/andriarezki.tech/demo/fleet/
install -d /var/www/andriarezki.tech/pcbench
install -m 644 pcbench/index.html /var/www/andriarezki.tech/pcbench/index.html
install -d /var/www/andriarezki.tech/demo/stok /var/www/andriarezki.tech/demo/booking /var/www/andriarezki.tech/apps/stok /var/www/andriarezki.tech/apps/booking
install -m 644 demo/stok/index.html /var/www/andriarezki.tech/demo/stok/index.html
install -m 644 demo/booking/index.html /var/www/andriarezki.tech/demo/booking/index.html
install -m 644 apps/stok/index.html /var/www/andriarezki.tech/apps/stok/index.html
install -m 644 apps/booking/index.html /var/www/andriarezki.tech/apps/booking/index.html
# langkah deploy lokal (tidak ikut repo)
if [ -f ops/deploy-private.sh ]; then . ops/deploy-private.sh; fi
echo deployed
