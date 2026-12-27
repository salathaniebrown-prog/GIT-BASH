#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xe3b36e8d reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x3941637defde0c523698cd708521fe678c4f13ef10aa8a8618403e400b8f7d55a3fbd8f2 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xc906131a reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0xf8ddebb01a053b2db8d789837f7859c0e1e8565d213abd5e909d3e932ee7aebf1681166b 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xe3b36e8d 2>/dev/null || true
