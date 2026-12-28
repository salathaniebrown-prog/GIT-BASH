#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x83f8fa8b reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x367f7038f87863964e3327b5a1eb7c594339198172c594a660d827ff6d614e91fe72cc06 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xdafc858e reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0xf4ecc1672158383a23c64a2835d2c0256e90ad88cfc1b428909795c5897b6321f8e493a6 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x83f8fa8b 2>/dev/null || true
