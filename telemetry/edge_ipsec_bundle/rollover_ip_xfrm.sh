#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xebb80cfb reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xccc1a4c8deae8735abf6827cf38c258e9a28013954365f37139bbba5f4fa9593d4888e4e 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xa85a3383 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x129732adb71f7b98115d3fdaf85ab80d0e99e744f0aebed0600e2b6f7f107dfeaebf7cff 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xebb80cfb 2>/dev/null || true
