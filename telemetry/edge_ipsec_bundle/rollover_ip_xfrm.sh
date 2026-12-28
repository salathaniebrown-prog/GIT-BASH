#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x3ed09737 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x31150131c458160d88d7cac962358bdf8978078884685bd886dac25c56e43d11d1c0366e 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xc85d8f5c reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x3eba3504ea3846021646a5d6afdf1f07ecaa2fb0a355cae9e48c31410b27737f8675f244 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x3ed09737 2>/dev/null || true
