# PANTAL · 판탈 예고 시네마틱

![PANTAL 타이틀 장면](cover.jpg)

2133년, 흰색과 파랑의 공중 제국 유니플란트가 버린 금속이 고철 도시 판탈에 쌓입니다. 그 잔해 속에서 로봇 T BO가 깨어납니다.

- 60초 실시간 3D 시네마틱이고, 끝나면 그대로 3인칭 조작으로 이어집니다.
- 외부 모델, 이미지, 네트워크 요청 없이 `index.html` 한 파일로 돌아갑니다.
- 아이폰 터치, 건너뛰기, 다시보기를 지원합니다.

## 보기

`index.html`을 브라우저로 열면 됩니다. 저장소의 **Settings → Pages**에서 `main` 가지의 `/ (root)`를 고르면 `https://eric1013-pro.github.io/pantal-cinematic/`에서도 볼 수 있습니다. 깃허브 무료 계정은 저장소가 Public일 때만 Pages를 켤 수 있습니다.

## 다른 사이트에 넣기

```html
<iframe src="https://eric1013-pro.github.io/pantal-cinematic/" title="PANTAL 예고 시네마틱" allow="fullscreen; autoplay" loading="lazy" style="width:100%;aspect-ratio:16/9;border:0"></iframe>
```

## 고치기

원본은 `source/src/`에 있습니다. 고친 뒤 다시 만듭니다.

```sh
cd source
V=이름 node build.mjs   # pantal.html
python3 pages.py        # 맨 위 index.html
```

사용한 오픈소스: [three.js](https://threejs.org), [Rapier](https://rapier.rs), [Pretendard](https://github.com/orioncactus/pretendard)
