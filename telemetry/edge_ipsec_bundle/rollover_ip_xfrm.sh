#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x18e903ce reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xbd06d15a568d4e114de21b01f2696289ff9346cc89d2114c38ea05353e114f2e17e2b6c0 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xceb29109 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x719f39253ae17558ff8ac8d6c4db8e1bd9a68b09c4e27b004f9ed5bb4c0b82612b99796e 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x18e903ce 2>/dev/null || true
