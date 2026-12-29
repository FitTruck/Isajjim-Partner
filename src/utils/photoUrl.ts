/** 서명은 조회할 때마다 바뀌므로 서명을 뺀 주소로 같은 사진인지 구분한다. */
export const photoKey = (url: string) => /^https?:/.test(url) ? url.split('?')[0] : url;
