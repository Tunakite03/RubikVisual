const twist = "R' D' R D"
const twistTwice = `${twist} ${twist}`

export const lessons = [
  {
    title: 'Dấu cộng xanh lá',
    goal: 'Ghép bốn cạnh xanh lá thành dấu cộng. Màu bên hông của mỗi cạnh phải trùng với tâm cùng mặt.',
    setup:
      'Giữ tâm xanh lá ở dưới, tâm xanh dương ở trên. Đưa cạnh có ô xanh lá ngửa lên ra phía trước, ngay trên tâm cùng màu với ô còn lại.',
    algorithm: 'F2',
    explanation:
      'Xoay mặt trước nửa vòng để đưa cạnh xanh lá xuống đáy. Làm tương tự với từng cạnh xanh lá còn lại, luôn căn màu bên hông trước khi xoay.',
  },
  {
    title: 'Góc xanh lá',
    goal: 'Hoàn thành mặt xanh lá và hàng dưới cùng của cả bốn mặt bên.',
    setup:
      'Giữ xanh lá ở dưới. Đặt góc xanh lá ở trên, phía trước bên phải, ngay trên khe có hai tâm bên trùng màu với góc. Trong ví dụ, ô xanh lá hướng sang phải.',
    algorithm: "R U R' U'",
    explanation:
      'Theo dõi góc xanh lá khi nó đi xuống khe. Nếu ô xanh lá quay hướng khác, lặp cả nhóm bốn nước đến khi góc khớp. Nếu góc bị kẹt ở dưới, dùng nhóm này để đưa nó lên rồi căn lại.',
  },
  {
    title: 'Tầng giữa',
    goal: 'Đưa bốn cạnh không có màu xanh lá hoặc xanh dương vào tầng giữa.',
    setup:
      'Giữ xanh dương ở trên. Xoay U để ô phía trước của cạnh cần ghép trùng màu tâm trước. Trong ví dụ, ô trên của cạnh trùng màu tâm phải.',
    algorithm: "U R U' R' U' F' U F",
    explanation:
      "Nước U đầu tiên đưa cạnh ra xa khe phải. Nước F cuối cùng ghép cạnh vào khe cùng góc xanh lá. Nếu cần sang trái, dùng U' L' U L U F U' F'. Nếu cạnh bị kẹt, chèn cạnh khác để đẩy nó lên.",
  },
  {
    title: 'Dấu cộng xanh dương',
    goal: 'Lật bốn cạnh trên để các ô xanh dương cùng hướng lên. Tạm bỏ qua các góc.',
    setup: 'Nhìn từ trên xuống, giữ dải xanh dương nằm ngang, nối cạnh trái với cạnh phải qua tâm xanh dương.',
    algorithm: "F R U R' U' F'",
    explanation:
      'Nếu chỉ có chấm xanh dương ở tâm, thực hiện một lượt. Khi thấy chữ L, đặt hai nhánh ở phía sau và bên trái rồi làm tiếp. Khi có dải ngang, làm thêm một lượt để tạo dấu cộng.',
  },
  {
    title: 'Khớp cạnh xanh dương',
    goal: 'Giữ dấu cộng xanh dương và căn màu bên hông của bốn cạnh trên với các tâm.',
    setup:
      'Xoay U để tìm hai cạnh khớp tâm. Nếu chúng kề nhau, giữ xanh dương ở trên và cầm sao cho hai cạnh đúng ở phía sau và bên phải.',
    algorithm: "R U R' U R U2 R' U",
    explanation:
      'Công thức đổi chỗ cạnh trước và cạnh trái. Nếu hai cạnh đúng nằm đối diện, làm một lượt rồi xoay U để tìm cặp kề nhau. Kiểm tra đủ bốn mặt bên trước khi chuyển bước.',
  },
  {
    title: 'Đặt góc xanh dương',
    goal: 'Đưa từng góc xanh dương đến đúng vị trí theo bộ ba màu, dù ô xanh dương còn nghiêng.',
    setup:
      'Giữ xanh dương ở trên. Tìm một góc có ba màu trùng với ba tâm xung quanh. Cầm khối sao cho góc đó ở trên, phía trước bên phải.',
    algorithm: "U R U' L' U R' U' L",
    explanation:
      'Góc trước bên phải đứng yên, ba góc còn lại đổi chỗ theo vòng. Nếu chưa có góc nào đúng, làm một lượt rồi tìm lại. Nếu mới đúng một góc, giữ góc đó và lặp công thức.',
  },
  {
    title: 'Xoay góc xanh dương',
    goal: 'Xoay các góc tại chỗ để hoàn thành cả sáu mặt.',
    setup: 'Đặt một góc có ô xanh dương nghiêng ở trên, phía trước bên phải. Giữ nguyên hướng cầm cho đến hết bài.',
    algorithm: `${twistTwice} U ${twistTwice} ${twistTwice} U'`,
    explanation:
      "Lặp đủ nhóm R' D' R D hai hoặc bốn lần đến khi ô xanh dương ngửa lên. Chỉ xoay tầng trên để đưa góc tiếp theo vào vị trí đó. Hai tầng dưới sẽ tạm xáo trộn. Xong mọi góc, căn lại tầng trên.",
  },
]
