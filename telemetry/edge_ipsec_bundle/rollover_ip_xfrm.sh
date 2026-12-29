#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xfed32f71 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x44d6d5ebac8888a95675ae1ba63e38d0f6a6b31538919f4449b6996ad32bfee120165bb6 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xcb9231d0 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x62f5e413986629bb76dffb12d4e87385d1471c3e2bce869b70b8d872d021ccd12d29fcbc 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xfed32f71 2>/dev/null || true
