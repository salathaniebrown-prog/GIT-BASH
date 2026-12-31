#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x1f6e56b0 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x1bdac803559e855e5a710a6862650ababe627310a63233d716cac51028227d25f5c62049 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0x2bff3ef0 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0xe6e0c528cc77334a352d604786bb76840b2d920c1220de7eddbdbcd9dd0e3d19d99c7839 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x1f6e56b0 2>/dev/null || true
