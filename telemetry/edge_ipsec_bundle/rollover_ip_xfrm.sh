#!/usr/bin/env bash
ip xfrm state add src 10.88.1.1 dst 10.88.2.1 proto esp spi 0x6e74141f reqid 101 mode tunnel aead 'rfc4106(gcm(aes))' 0xff8df78d2764674bfb0d4b6583db1e669365e219deab9ce7f893c3566ad55f52009b7fb0 128
ip xfrm state add src 10.88.2.1 dst 10.88.1.1 proto esp spi 0xa4a534ad reqid 102 mode tunnel aead 'rfc4106(gcm(aes))' 0x79b95228d8547c566477d9e426bf652a431af7ae23aba52e6bf82477bac0849e77c47c54 128
ip xfrm policy update src 10.88.10.0/24 dst 10.88.20.0/24 dir out tmpl src 10.88.1.1 dst 10.88.2.1 proto esp reqid 101 mode tunnel
ip xfrm policy update src 10.88.20.0/24 dst 10.88.10.0/24 dir in tmpl src 10.88.2.1 dst 10.88.1.1 proto esp reqid 102 mode tunnel
sleep 2
ip xfrm state deleteall proto esp spi != 0x6e74141f 2>/dev/null || true
