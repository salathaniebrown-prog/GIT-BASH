#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x35dce7fd reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x950aea169b6894756367d6e2620856f404f52fdfdd802d8b8539f9ae9d9e5458b52f9dae 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xed2b84b3 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x763581afa6a091a68ef5c3400bce106dd6b2a3b0c1c968a39ffa5fe10aa98be333cdd4f2 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x35dce7fd 2>/dev/null || true
