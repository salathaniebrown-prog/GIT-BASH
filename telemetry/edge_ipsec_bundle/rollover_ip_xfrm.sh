#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0xc2dce116 reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0x74ea4845184dce8c43d6bd46f200f7a8d886ca6f2f7a9c4019aab9435134287efac9acce 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xd8897834 reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x3b9a18f5e3cfcf17698bb9a1823f529457aede8bf3f0a8cf682474ba566adf376885578e 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0xc2dce116 2>/dev/null || true
