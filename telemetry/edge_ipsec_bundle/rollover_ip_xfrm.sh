#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x23eb4f34 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x3a4e2b5ac0abab9739b42dd62e345597c404cddcced86f3ef62aec1cb17ba8814415c926 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x48b7d2e1 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x97f36be0c0491107278f444677ddf844885421c4ad5b20b5c3c6d8fd52ab39f8518d0653 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x23eb4f34 2>/dev/null || true
