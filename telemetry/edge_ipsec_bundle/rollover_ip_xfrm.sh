#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x85a1d9d2 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xfa320f86db21e1f22bae8b908116db2e6f5ee6f8c9e7a6d48cba6ed77cfc7dfc5be407ef 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xc55a2f2a reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x935b8342d6ebdae630c8a58088c1c7b35f25686b69147109d2d400477f4334e77e984df2 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x85a1d9d2 2>/dev/null || true
