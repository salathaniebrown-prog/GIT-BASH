#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xb114606a reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x37b17913b6f22d72578e0d79996016ba9b769d1faeb6674d651e8e5129ab5b09f3b2c7cd 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x65154c3d reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x1289f21d54a9fba23377f72215eaf20fcda6816d68257778ee9ece3654ebf41bd98fc4b0 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xb114606a 2>/dev/null || true
