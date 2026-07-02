var __reflect = (this && this.__reflect) || function (p, c, t) {
    p.__class__ = c, t ? t.push(c) : t = [c], p.__types__ = p.__types__ ? t.concat(p.__types__) : t;
};
var __extends = this && this.__extends || function __extends(t, e) { 
 function r() { 
 this.constructor = t;
}
for (var i in e) e.hasOwnProperty(i) && (t[i] = e[i]);
r.prototype = e.prototype, t.prototype = new r();
};
/**
 * 围住神经猫 - Surround the Cat
 * 10x10 六边形网格，玩家点击放置障碍物，猫用贪心算法逃向边界
 */
var CatGame = (function (_super) {
    __extends(CatGame, _super);
    function CatGame() {
        var _this = _super.call(this) || this;
        // ========== 数据模型 ==========
        /** board[row][col]: 0=空, 1=障碍物, 2=猫 */
        _this.board = [];
        /** 猫走过的路径标记（独立追踪，不受障碍物覆盖影响） */
        _this.trailCells = [];
        _this.catCol = 5;
        _this.catRow = 5;
        _this.gameOver = false;
        _this.catEscaped = false;
        _this.moveCount = 0;
        /** 每个格子是一个 Sprite 容器：内含底板 Bitmap + 覆盖物 Bitmap + 触摸 Shape */
        _this.cellContainers = [];
        /** 棋盘在容器中的偏移 */
        _this.originX = 0;
        _this.originY = 0;
        _this.addEventListener(egret.Event.ADDED_TO_STAGE, _this.onAddToStage, _this);
        return _this;
    }
    // ==================== 初始化 ====================
    CatGame.prototype.onAddToStage = function () {
        this.initData();
        this.createBackground();
        this.createTitle();
        this.calcOrigin();
        this.createBoardShapes();
        this.createInfoLabel();
        this.renderAll();
    };
    CatGame.prototype.initData = function () {
        for (var r = 0; r < CatGame.BOARD_SIZE; r++) {
            this.board[r] = [];
            this.trailCells[r] = [];
            for (var c = 0; c < CatGame.BOARD_SIZE; c++) {
                this.board[r][c] = 0;
                this.trailCells[r][c] = false;
            }
        }
        this.board[5][5] = 2;
        this.catCol = 5;
        this.catRow = 5;
        this.gameOver = false;
        this.catEscaped = false;
        this.moveCount = 0;
        // 放置初始障碍物，让游戏有可能获胜
        this.placeInitialObstacles();
    };
    /** 随机放置初始障碍物，避开猫及其邻居 */
    CatGame.prototype.placeInitialObstacles = function () {
        var SIZE = CatGame.BOARD_SIZE;
        var N = CatGame.INITIAL_OBSTACLES;
        // 收集所有不可放置障碍物的位置（猫 + 邻居）
        var forbidden = [];
        for (var r = 0; r < SIZE; r++) {
            forbidden[r] = [];
            for (var c = 0; c < SIZE; c++) {
                forbidden[r][c] = false;
            }
        }
        // 标记猫位置
        forbidden[this.catRow][this.catCol] = true;
        // 标记猫的邻居（猫在奇数行 row=5，用 ODD 邻居集）
        var catNeighbors = (this.catRow & 1) === 0
            ? CatGame.NEIGHBORS_EVEN : CatGame.NEIGHBORS_ODD;
        for (var _i = 0, catNeighbors_1 = catNeighbors; _i < catNeighbors_1.length; _i++) {
            var _a = catNeighbors_1[_i], dc = _a[0], dr = _a[1];
            var nc = this.catCol + dc;
            var nr = this.catRow + dr;
            if (nc >= 0 && nc < SIZE && nr >= 0 && nr < SIZE) {
                forbidden[nr][nc] = true;
            }
        }
        // 收集所有可放置位置
        var candidates = [];
        for (var r = 0; r < SIZE; r++) {
            for (var c = 0; c < SIZE; c++) {
                if (!forbidden[r][c]) {
                    candidates.push({ col: c, row: r });
                }
            }
        }
        // Fisher-Yates 洗牌
        for (var i = candidates.length - 1; i > 0; i--) {
            var j = Math.floor(Math.random() * (i + 1));
            var tmp = candidates[i];
            candidates[i] = candidates[j];
            candidates[j] = tmp;
        }
        // 取前 N 个放置障碍物
        var count = Math.min(N, candidates.length);
        for (var i = 0; i < count; i++) {
            var _b = candidates[i], col = _b.col, row = _b.row;
            this.board[row][col] = 1;
        }
    };
    // ==================== UI 创建 ====================
    CatGame.prototype.createBackground = function () {
        // 使用位图背景
        var bg = new egret.Bitmap(RES.getRes("game_background_jpg"));
        bg.width = this.stage.stageWidth;
        bg.height = this.stage.stageHeight;
        this.addChild(bg);
    };
    CatGame.prototype.createTitle = function () {
        // 使用 Game_Title.png 图片作为标题
        var title = new egret.Bitmap(RES.getRes("game_title_png"));
        title.x = (this.stage.stageWidth - title.width) / 2;
        title.y = 20;
        this.addChild(title);
    };
    /** 计算棋盘居中偏移 */
    CatGame.prototype.calcOrigin = function () {
        var hw = CatGame.SQRT3 / 2 * CatGame.CELL_SIZE * CatGame.HEX_SCALE;
        var hh = CatGame.CELL_SIZE * CatGame.HEX_SCALE;
        var minX = Infinity, maxX = -Infinity;
        var minY = Infinity, maxY = -Infinity;
        for (var r = 0; r < CatGame.BOARD_SIZE; r++) {
            for (var c = 0; c < CatGame.BOARD_SIZE; c++) {
                var _a = this.hexToPixel(c, r), x = _a.x, y = _a.y;
                minX = Math.min(minX, x - hw);
                maxX = Math.max(maxX, x + hw);
                minY = Math.min(minY, y - hh);
                maxY = Math.max(maxY, y + hh);
            }
        }
        var gridW = maxX - minX;
        var gridH = maxY - minY;
        this.originX = (this.stage.stageWidth - gridW) / 2 - minX;
        this.originY = (this.stage.stageHeight - gridH) / 2 - minY + 150;
    };
    CatGame.prototype.createBoardShapes = function () {
        var _this = this;
        this.boardContainer = new egret.Sprite();
        this.addChild(this.boardContainer);
        var cellSize = CatGame.CELL_SIZE * CatGame.HEX_SCALE * 2; // 位图显示直径
        for (var r = 0; r < CatGame.BOARD_SIZE; r++) {
            this.cellContainers[r] = [];
            var _loop_1 = function (c) {
                var _a = this_1.hexToPixel(c, r), x = _a.x, y = _a.y;
                var px = this_1.originX + x;
                var py = this_1.originY + y;
                // 容器
                var container = new egret.Sprite();
                container.x = px - cellSize / 2;
                container.y = py - cellSize / 2;
                container.touchEnabled = true;
                var col = c, row = r;
                container.addEventListener(egret.TouchEvent.TOUCH_TAP, function () { return _this.onCellTap(col, row); }, this_1);
                // 底板位图
                var baseBmp = new egret.Bitmap(RES.getRes("cell_empty_png"));
                baseBmp.width = cellSize;
                baseBmp.height = cellSize;
                container.addChild(baseBmp);
                // 六边形触摸区域
                var hitShape = new egret.Shape();
                hitShape.graphics.beginFill(0x000000, 0.01);
                this_1.drawHexPath(hitShape.graphics, cellSize / 2, cellSize / 2, CatGame.CELL_SIZE * CatGame.HEX_SCALE);
                hitShape.graphics.endFill();
                container.addChild(hitShape);
                this_1.boardContainer.addChild(container);
                this_1.cellContainers[r][c] = container;
            };
            var this_1 = this;
            for (var c = 0; c < CatGame.BOARD_SIZE; c++) {
                _loop_1(c);
            }
        }
        // 猫 MovieClip 序列帧动画
        var factory = new egret.MovieClipDataFactory(RES.getRes("sprite_cat_json"), RES.getRes("sprite_cat_png"));
        var mcData = factory.generateMovieClipData("cat");
        this.catMc = new egret.MovieClip(mcData);
        this.catMc.width = cellSize * 0.8;
        this.catMc.height = cellSize * 0.8;
        this.catMc.anchorOffsetX = cellSize - 12;
        this.catMc.anchorOffsetY = cellSize + 35;
        this.catMc.play(-1); // -1 = 无限循环播放
        this.boardContainer.addChild(this.catMc);
    };
    CatGame.prototype.createInfoLabel = function () {
        this.infoLabel = new egret.TextField();
        this.infoLabel.size = 22;
        this.infoLabel.textColor = 0xFFFFFF;
        this.infoLabel.textAlign = egret.HorizontalAlign.CENTER;
        this.infoLabel.width = this.stage.stageWidth;
        this.addChild(this.infoLabel);
        this.updateInfoLabel();
    };
    // ==================== 坐标转换 ====================
    /** odd-r offset 六边形坐标 → 像素坐标 */
    CatGame.prototype.hexToPixel = function (col, row) {
        var x = CatGame.SQRT3 * CatGame.CELL_SIZE * (col + 0.5 * (row & 1));
        var y = 1.5 * CatGame.CELL_SIZE * row;
        return { x: x, y: y };
    };
    // ==================== 渲染 ====================
    CatGame.prototype.renderAll = function () {
        for (var r = 0; r < CatGame.BOARD_SIZE; r++) {
            for (var c = 0; c < CatGame.BOARD_SIZE; c++) {
                this.renderCell(c, r);
            }
        }
        // 更新猫图片位置
        this.updateCatPosition();
    };
    CatGame.prototype.renderCell = function (col, row) {
        var container = this.cellContainers[row][col];
        var state = this.board[row][col];
        var cellSize = CatGame.CELL_SIZE * CatGame.HEX_SCALE * 2;
        // 移除旧覆盖物（保留 index 0 底板和 index 1 hitShape）
        while (container.numChildren > 2) {
            container.removeChildAt(2);
        }
        // 底板：猫走过的路径用 Cell_obstacled，其他用 Cell_empty
        var baseBmp = container.getChildAt(0);
        baseBmp.texture = this.trailCells[row][col]
            ? RES.getRes("cell_obstacled_png")
            : RES.getRes("cell_empty_png");
        // 障碍物覆盖（在路径底板上叠加）
        if (state === 1) {
            var obsBmp = new egret.Bitmap(RES.getRes("game_obstacle_png"));
            obsBmp.width = cellSize;
            obsBmp.height = cellSize;
            obsBmp.anchorOffsetX = obsBmp.width / 2;
            obsBmp.anchorOffsetY = obsBmp.height / 2;
            container.addChild(obsBmp);
            obsBmp.x += obsBmp.width / 2;
            obsBmp.y += obsBmp.height / 2;
            obsBmp.scaleX = 0.75;
            obsBmp.scaleY = 0.75;
        }
    };
    /** 更新猫动画的屏幕位置 */
    CatGame.prototype.updateCatPosition = function () {
        var _a = this.hexToPixel(this.catCol, this.catRow), x = _a.x, y = _a.y;
        this.catMc.x = this.originX + x;
        this.catMc.y = this.originY + y;
        this.catMc.visible = true;
    };
    /** 绘制一个六边形路径（不包含 beginFill/endFill） */
    CatGame.prototype.drawHexPath = function (g, cx, cy, r) {
        for (var i = 0; i < 6; i++) {
            var angle = Math.PI / 180 * (60 * i - 30);
            var px = cx + r * Math.cos(angle);
            var py = cy + r * Math.sin(angle);
            if (i === 0) {
                g.moveTo(px, py);
            }
            else {
                g.lineTo(px, py);
            }
        }
        // 闭合
        var a0 = -Math.PI / 6;
        g.lineTo(cx + r * Math.cos(a0), cy + r * Math.sin(a0));
    };
    /** 更新底部信息栏 */
    CatGame.prototype.updateInfoLabel = function () {
        if (this.gameOver) {
            this.infoLabel.text = "";
            return;
        }
        this.infoLabel.text = "\u7B2C " + this.moveCount + " \u6B65  \u2014  \u70B9\u51FB\u7A7A\u683C\u653E\u7F6E\u969C\u788D\u7269";
        // 放在棋盘下方
        var lastRowY = this.originY + 1.5 * CatGame.CELL_SIZE * (CatGame.BOARD_SIZE - 1);
        this.infoLabel.y = lastRowY + CatGame.CELL_SIZE + 30;
    };
    // ==================== 触摸交互 ====================
    CatGame.prototype.onCellTap = function (col, row) {
        var _this = this;
        if (this.gameOver)
            return;
        if (this.board[row][col] === 1)
            return;
        // 放置障碍物
        this.board[row][col] = 1;
        console.log("put obs at: (" + row + ", " + col + ")");
        this.renderCell(col, row);
        this.moveCount++;
        this.updateInfoLabel();
        // 短暂延迟后猫移动（让玩家看到障碍物出现）
        egret.setTimeout(function () {
            if (!_this.gameOver) {
                _this.catMove();
            }
        }, this, 150);
    };
    // ==================== 猫 AI ====================
    CatGame.prototype.catMove = function () {
        var neighbors = this.getValidNeighbors(this.catCol, this.catRow);
        // 无路可走 → 猫被困
        if (neighbors.length === 0) {
            this.endGame(false);
            return;
        }
        // 优先检查：是否有邻居在边界（猫直接逃脱）
        for (var _i = 0, neighbors_1 = neighbors; _i < neighbors_1.length; _i++) {
            var n = neighbors_1[_i];
            if (this.isBoundary(n.col, n.row)) {
                this.moveCatTo(n.col, n.row);
                this.endGame(true);
                return;
            }
        }
        // Dijkstra 最短路径：找猫到最近边界的最短路径
        var path = this.findShortestPathToBoundary(this.catCol, this.catRow);
        if (path && path.length >= 2) {
            // path[0] 是猫当前位置，path[1] 是下一步
            this.moveCatTo(path[1].col, path[1].row);
        }
        else {
            // 所有可达边界被堵死 → 猫被困
            this.endGame(false);
        }
    };
    /**
     * Dijkstra 最短路径算法：从 (startCol, startRow) 出发，
     * 找到达任意边界格的最短路径。所有边权重为 1。
     * @returns 路径数组（含起点），或 null 表示无路可达边界
     */
    CatGame.prototype.findShortestPathToBoundary = function (startCol, startRow) {
        var SIZE = CatGame.BOARD_SIZE;
        // 距离和路径记录
        var dist = [];
        var prev = [];
        var visited = [];
        for (var r = 0; r < SIZE; r++) {
            dist[r] = [];
            prev[r] = [];
            visited[r] = [];
            for (var c = 0; c < SIZE; c++) {
                dist[r][c] = Infinity;
                prev[r][c] = null;
                visited[r][c] = false;
            }
        }
        dist[startRow][startCol] = 0;
        // 主循环：每次选距离最小的未访问节点
        for (var i = 0; i < SIZE * SIZE; i++) {
            var minDist = Infinity;
            var uCol = -1, uRow = -1;
            for (var r = 0; r < SIZE; r++) {
                for (var c = 0; c < SIZE; c++) {
                    if (!visited[r][c] && dist[r][c] < minDist) {
                        minDist = dist[r][c];
                        uCol = c;
                        uRow = r;
                    }
                }
            }
            if (uCol === -1)
                break; // 无可达节点
            visited[uRow][uCol] = true;
            // 到达边界（排除起点就是边界的情况）
            if (this.isBoundary(uCol, uRow) &&
                !(uCol === startCol && uRow === startRow)) {
                return this.reconstructPath(prev, uCol, uRow);
            }
            // 松弛邻居
            var nbrs = this.getValidNeighbors(uCol, uRow);
            for (var _i = 0, nbrs_1 = nbrs; _i < nbrs_1.length; _i++) {
                var n = nbrs_1[_i];
                if (!visited[n.row][n.col]) {
                    var newDist = dist[uRow][uCol] + 1;
                    if (newDist < dist[n.row][n.col]) {
                        dist[n.row][n.col] = newDist;
                        prev[n.row][n.col] = { col: uCol, row: uRow };
                    }
                }
            }
        }
        return null; // 无路可达边界
    };
    /** 根据 prev 数组回溯重建路径 */
    CatGame.prototype.reconstructPath = function (prev, endCol, endRow) {
        var path = [];
        var cur = { col: endCol, row: endRow };
        while (cur) {
            path.unshift(cur);
            cur = prev[cur.row][cur.col];
        }
        return path;
    };
    /** 获取有效邻居（在棋盘内且非障碍物），根据行奇偶性使用不同邻居集 */
    CatGame.prototype.getValidNeighbors = function (col, row) {
        var result = [];
        var offsets = (row & 1) === 0 ? CatGame.NEIGHBORS_EVEN : CatGame.NEIGHBORS_ODD;
        for (var _i = 0, offsets_1 = offsets; _i < offsets_1.length; _i++) {
            var _a = offsets_1[_i], dc = _a[0], dr = _a[1];
            var nc = col + dc;
            var nr = row + dr;
            if (nc >= 0 && nc < CatGame.BOARD_SIZE &&
                nr >= 0 && nr < CatGame.BOARD_SIZE &&
                this.board[nr][nc] !== 1) {
                result.push({ col: nc, row: nr });
            }
        }
        return result;
    };
    CatGame.prototype.isBoundary = function (col, row) {
        return col === 0 || col === CatGame.BOARD_SIZE - 1 ||
            row === 0 || row === CatGame.BOARD_SIZE - 1;
    };
    /** 到边界的启发式距离：取到四条边距离的最小值 */
    CatGame.prototype.distToBoundary = function (col, row) {
        return Math.min(col, CatGame.BOARD_SIZE - 1 - col, row, CatGame.BOARD_SIZE - 1 - row);
    };
    /** 移动猫到目标格 */
    CatGame.prototype.moveCatTo = function (col, row) {
        // 旧猫位置标记为路径，board 恢复为空（trailCells 独立记录）
        this.trailCells[this.catRow][this.catCol] = true;
        this.board[this.catRow][this.catCol] = 0;
        this.renderCell(this.catCol, this.catRow);
        // 放置新猫位置
        this.catCol = col;
        this.catRow = row;
        this.board[this.catRow][this.catCol] = 2;
        this.updateCatPosition();
    };
    // ==================== 胜负判定 ====================
    CatGame.prototype.endGame = function (catWon) {
        this.gameOver = true;
        this.catEscaped = catWon;
        this.updateInfoLabel();
        this.showResult(catWon);
    };
    CatGame.prototype.showResult = function (catWon) {
        var _this = this;
        var W = this.stage.stageWidth;
        var H = this.stage.stageHeight;
        // 半透明遮罩
        var overlay = new egret.Shape();
        overlay.graphics.beginFill(0x000000, 0.55);
        overlay.graphics.drawRect(0, 0, W, H);
        overlay.graphics.endFill();
        overlay.touchEnabled = true;
        this.addChild(overlay);
        // 结果面板容器
        this.resultContainer = new egret.Sprite();
        this.addChild(this.resultContainer);
        // 结果面板背景
        var panelKey = catWon ? "pannel_lose_png" : "pannel_win_png";
        var panel = new egret.Bitmap(RES.getRes(panelKey));
        panel.x = (W - panel.width) / 2;
        panel.y = (H - panel.height) / 2 - 40;
        this.resultContainer.addChild(panel);
        // 面板内的步数文字
        var stepLabel = new egret.TextField();
        stepLabel.text = "\u7528\u4E86 " + this.moveCount + " \u6B65";
        stepLabel.size = 28;
        stepLabel.textColor = 0xFFFFFF;
        stepLabel.bold = true;
        stepLabel.textAlign = egret.HorizontalAlign.CENTER;
        stepLabel.width = panel.width;
        stepLabel.x = panel.x;
        stepLabel.y = panel.y + panel.height * 0.4;
        this.resultContainer.addChild(stepLabel);
        // 按钮（垂直排列）
        var btnStartY = panel.y + panel.height - 295;
        var panelCX = panel.x + panel.width / 2;
        if (catWon) {
            // 猫逃脱（玩家输）：重开 + 退出
            this.addResultButton("button_restart_png", panelCX, btnStartY, function () { return _this.restartFromResult(overlay); });
            this.addResultButton("button_quit_png", panelCX, btnStartY + 120, function () { return _this.quitGame(); });
        }
        else {
            // 围住猫（玩家赢）：分享 + 重开 + 退出
            this.addResultButton("button_share_png", panelCX, btnStartY, function () { return _this.shareResult(); });
            this.addResultButton("button_restart_png", panelCX, btnStartY + 120, function () { return _this.restartFromResult(overlay); });
            this.addResultButton("button_quit_png", panelCX, btnStartY + 240, function () { return _this.quitGame(); });
        }
    };
    CatGame.prototype.addResultButton = function (resKey, cx, cy, onClick) {
        var btn = new egret.Bitmap(RES.getRes(resKey));
        btn.x = cx - btn.width / 2;
        btn.y = cy - btn.height / 2;
        btn.touchEnabled = true;
        btn.addEventListener(egret.TouchEvent.TOUCH_TAP, onClick, this);
        this.resultContainer.addChild(btn);
    };
    CatGame.prototype.restartFromResult = function (overlay) {
        if (this.resultContainer && this.resultContainer.parent) {
            this.resultContainer.parent.removeChild(this.resultContainer);
        }
        if (overlay && overlay.parent) {
            overlay.parent.removeChild(overlay);
        }
        this.resetGame();
    };
    CatGame.prototype.shareResult = function () {
        // 简单分享提示（浏览器环境下）
        console.log("分享结果：我在围住神经猫中用了 " + this.moveCount + " 步！");
    };
    CatGame.prototype.quitGame = function () {
        // 返回开始界面：派发事件给 Main
        this.dispatchEventWith("quitToStart");
    };
    // ==================== 重置 ====================
    CatGame.prototype.resetGame = function () {
        this.initData();
        this.renderAll();
        this.updateCatPosition();
        this.updateInfoLabel();
    };
    /** 清理资源 */
    CatGame.prototype.dispose = function () {
        this.removeEventListener(egret.Event.ADDED_TO_STAGE, this.onAddToStage, this);
        // 清理所有子对象
        while (this.numChildren > 0) {
            this.removeChildAt(0);
        }
    };
    // ========== 常量 ==========
    CatGame.BOARD_SIZE = 11;
    CatGame.CELL_SIZE = 30; // 六边形半径
    CatGame.SQRT3 = Math.sqrt(3);
    CatGame.HEX_SCALE = 0.9; // 格子间隙
    CatGame.INITIAL_OBSTACLES = 20; // 初始障碍物数量
    /** 六边形邻居偏移 - 偶数行 (row & 1 == 0) */
    CatGame.NEIGHBORS_EVEN = [
        [-1, -1], [0, -1],
        [-1, 0], [1, 0],
        [-1, 1], [0, 1] // 下方
    ];
    /** 六边形邻居偏移 - 奇数行 (row & 1 == 1) */
    CatGame.NEIGHBORS_ODD = [
        [0, -1], [1, -1],
        [-1, 0], [1, 0],
        [0, 1], [1, 1] // 下方
    ];
    // ========== 颜色常量 ==========
    CatGame.CLR_BG = 0x2E5F3E;
    return CatGame;
}(egret.DisplayObjectContainer));
__reflect(CatGame.prototype, "CatGame");
//# sourceMappingURL=CatGame.js.map