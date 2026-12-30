#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x9d4a1ed8 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x5c2ebf0e3a9e7ddac34589c584a8dc2136dddc6845b483c05d11e0314e29b8eccfebbf99 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x7be9dd5e reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x5497f14ca77a272cc2cc4fe621c1fae37fe87d29d0b95b51c6558e82dd65553399263d9c 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x9d4a1ed8 2>/dev/null || true
