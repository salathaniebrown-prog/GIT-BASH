#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x2113c81a reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xc552a01d9e5ca5f96ac32c94d3b1a1739eaac3e7bedcb8777824cca5ffc33ed557b871f7 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x1e79e710 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x7ecfd69d2776f46c9a988553b7d59f6ce30ae21cb2a789426343f015ffaa9efd38a4fa61 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x2113c81a 2>/dev/null || true
