#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xbf9808a2 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x7a590b2fe4665b42ded3f26bdb0aae5ff1f8cae6dd521e270d7441f8ecfe8c770e317f81 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x806c475f reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x3fd4fbe04fcd65fb074ae9defcaa6a7354940d55c0a0891b9704ba34f62399b5059ef68d 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xbf9808a2 2>/dev/null || true
