#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x32b5f285 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xfda7a969c00c30dc9bb6ebe0acf7078566dd78f23fe62ae95722738704ae321b4d4e47cc 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x16ed025a reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0xd6dcdc3ffdb3e1ea847155f9d84a61f17a111e5de52beea548aa5202878918a5c240bb86 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x32b5f285 2>/dev/null || true
