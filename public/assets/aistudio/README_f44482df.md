# NHÂN VẬT NAM 3D – DẤU CHÂN DI SẢN

Bộ mã dựng mô hình thật từ bốn góc ảnh, gắn xương và đưa vào web. Không ghép khối hình học giả nhân vật.

## Chạy dựng mô hình
1. Cần Python 3.10+, internet và API key Meshy (có thể mất credits). Tạo API key ở Meshy; không chia sẻ key qua trình duyệt hoặc mã nguồn.
2. Mở terminal ở thư mục này. Chạy:
   `python -m pip install requests pillow`
3. PowerShell Windows: `$env:MESHY_API_KEY="API_KEY_CUA_CO"`
   macOS/Linux: `export MESHY_API_KEY="API_KEY_CUA_CO"`
4. Chạy `python create_character.py`. Script tự cắt bốn góc khác nhau từ hai ảnh tham chiếu, tạo mô hình, tải GLB rồi yêu cầu rigging. Nếu API trả lỗi rigging, file mô hình tĩnh vẫn có thể dùng. Có thể chạy `python create_character.py --skip-rig` nếu chỉ cần mô hình tĩnh.
5. Chạy `python -m http.server 8000`, mở http://localhost:8000. Cần internet để tải thư viện Three.js. Dùng chuột xoay mô hình 360° và thử đi bộ/chạy.

## Các file được tạo khi API hoàn tất
- assets/models/student-male.glb: mô hình có texture.
- assets/models/student-male-rigged.glb: mô hình gắn xương.
- assets/models/student-male-walk.glb: đi bộ.
- assets/models/student-male-run.glb: chạy.

Các file GLB chưa được tạo sẵn: cần API key và credits. Chất lượng dựng tự động không thể đảm bảo giống tuyệt đối ảnh; cần kiểm tra hình dáng mặt, bàn tay, ba lô, UV, biến dạng khớp và tinh chỉnh trong Blender nếu cần. Chớp mắt, vẫy tay và idle động cần clip/morph target tương ứng; không giả bằng cách xoay toàn thân.

Tài liệu: https://docs.meshy.ai/en/api/v2/multi-image-to-3d
https://docs.meshy.ai/en/api/v2/rigging
https://threejs.org/docs/pages/GLTFLoader.html
