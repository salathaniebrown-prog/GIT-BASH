#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xab252faa reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xc8bbd6c1ba5eafe9797cd9b6380bfad4dda44b3e8ff5e4d6309686c4c883d2854763b1f1 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x2178c594 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x56b44189716af2107f3190777d8598b7c9fd25cd1575fda10effe0396139c6f8a425b233 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xab252faa 2>/dev/null || true
