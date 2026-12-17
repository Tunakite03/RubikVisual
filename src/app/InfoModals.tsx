import { defaultFaceColorName } from '@/domain/cube'
import { Modal } from '@/components/ui'

export type InfoModalType = '' | 'shortcuts' | 'diagram'

export function InfoModals({ modal, onClose }: { modal: InfoModalType; onClose: () => void }) {
  if (!modal) return null

  if (modal === 'shortcuts') {
    return (
      <Modal title="Phím tắt" close={onClose}>
        <div className="kbd-group">
          <h3>Xoay mặt &amp; Chiều xoay</h3>
          <div className="kbd-list">
            <div className="kbd-row">
              <span className="kbd-keys">
                <kbd>R</kbd>
                <kbd>L</kbd>
                <kbd>U</kbd>
                <kbd>D</kbd>
                <kbd>F</kbd>
                <kbd>B</kbd>
              </span>
              <span>Xoay 6 mặt ngoài</span>
            </div>
            <div className="kbd-row">
              <span className="kbd-keys">
                <kbd>M</kbd>
                <kbd>E</kbd>
                <kbd>S</kbd>
                <kbd>x</kbd>
                <kbd>y</kbd>
                <kbd>z</kbd>
              </span>
              <span>Lớp giữa &amp; xoay cả khối (Mô phỏng)</span>
            </div>
            <div className="kbd-row">
              <span className="kbd-keys">
                <kbd>Shift</kbd> + <kbd>Phím</kbd>
              </span>
              <span>Xoay ngược chiều kim đồng hồ (′)</span>
            </div>
            <div className="kbd-row">
              <span className="kbd-keys">
                <kbd>1</kbd>
                <kbd>2</kbd>
                <kbd>3</kbd>
              </span>
              <span>Chuyển chiều Thuận / Nghịch / 180°</span>
            </div>
          </div>
        </div>

        <div className="kbd-group">
          <h3>Huấn luyện &amp; Điều hướng</h3>
          <div className="kbd-list">
            <div className="kbd-row">
              <span className="kbd-keys">
                <kbd>Space</kbd>
              </span>
              <span>Bắt đầu / Tạm dừng đồng hồ (hoặc Phát/Dừng)</span>
            </div>
            <div className="kbd-row">
              <span className="kbd-keys">
                <kbd>Backspace</kbd>
              </span>
              <span>Hoàn tác nước vừa xoay</span>
            </div>
            <div className="kbd-row">
              <span className="kbd-keys">
                <kbd>H</kbd>
              </span>
              <span>Bật / Tắt gợi ý lời giải (Huấn luyện)</span>
            </div>
            <div className="kbd-row">
              <span className="kbd-keys">
                <kbd>Enter</kbd>
              </span>
              <span>Chuyển bài tiếp theo sau khi hoàn thành</span>
            </div>
            <div className="kbd-row">
              <span className="kbd-keys">
                <kbd>←</kbd>
                <kbd>→</kbd>
              </span>
              <span>Lùi / Tiến từng nước (Mô phỏng &amp; Hướng dẫn)</span>
            </div>
            <div className="kbd-row">
              <span className="kbd-keys">
                <kbd>Esc</kbd>
              </span>
              <span>Thu nhỏ toàn màn hình hoặc bỏ chọn viên</span>
            </div>
          </div>
        </div>
      </Modal>
    )
  }

  return (
    <Modal title="Cách đọc sơ đồ" close={onClose}>
      <p>
        Đọc từ trong ra ngoài, trục X gồm R, M, L. Trục Y gồm U, E, D. Trục Z gồm F, S, B. Ba vòng trong cùng
        ứng với ba mặt nhìn thấy ở góc nhìn mặc định.
      </p>
      <p>
        Mỗi cặp vòng khác trục giao nhau ở hai ô thuộc hai mặt đối diện. Điểm gần tâm nhóm vòng còn lại hơn
        thuộc mặt R, U hoặc F. Điểm xa hơn thuộc L, D hoặc B. Với hai nhóm X và Z, cụm trên là mặt U (mặc
        định {defaultFaceColorName('U')}), cụm dưới là mặt D (mặc định {defaultFaceColorName('D')}).
      </p>
      <p>
        Một lượt xoay 90° dịch 12 điểm trên vòng đi ba vị trí. Khi xoay mặt ngoài, tám ô bao quanh tâm của mặt
        đó cũng đổi chỗ.
      </p>
      <p>
        Nhấn đường tròn hoặc chữ trên vòng để xoay lớp đó. Chọn một điểm để tìm các ô cùng viên. Số ô từ 1 đến
        9 được đọc theo hàng khi nhìn trực diện mỗi mặt. Biểu tượng lưới mở hình trải sáu mặt.
      </p>
    </Modal>
  )
}
