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
 * 开始界面：背景 + 标题 + 开始/退出按钮
 */
var StartScreen = (function (_super) {
    __extends(StartScreen, _super);
    function StartScreen() {
        var _this = _super.call(this) || this;
        _this.addEventListener(egret.Event.ADDED_TO_STAGE, _this.onAddToStage, _this);
        return _this;
    }
    StartScreen.prototype.onAddToStage = function () {
        var _this = this;
        var W = this.stage.stageWidth;
        var H = this.stage.stageHeight;
        // 背景
        var bg = new egret.Bitmap(RES.getRes("game_background_jpg"));
        bg.width = W;
        bg.height = H;
        this.addChild(bg);
        // 半透明遮罩让按钮更突出
        var mask = new egret.Shape();
        mask.graphics.beginFill(0x000000, 0.35);
        mask.graphics.drawRect(0, 0, W, H);
        mask.graphics.endFill();
        this.addChild(mask);
        // 标题
        var title = new egret.Bitmap(RES.getRes("game_title_png"));
        title.x = (W - title.width) / 2;
        title.y = H * 0.15;
        this.addChild(title);
        // 开始按钮
        var startBtn = this.createButton("button_start_png", W / 2, H * 0.52, function () {
            if (_this.onStart)
                _this.onStart();
        });
        this.addChild(startBtn);
        // 退出按钮
        var quitBtn = this.createButton("button_quit_png", W / 2, H * 0.67, function () {
            if (_this.onQuit)
                _this.onQuit();
        });
        this.addChild(quitBtn);
    };
    StartScreen.prototype.createButton = function (resKey, cx, cy, onClick) {
        var btn = new egret.Bitmap(RES.getRes(resKey));
        btn.x = cx - btn.width / 2;
        btn.y = cy - btn.height / 2;
        btn.touchEnabled = true;
        btn.addEventListener(egret.TouchEvent.TOUCH_TAP, onClick, this);
        return btn;
    };
    return StartScreen;
}(egret.DisplayObjectContainer));
__reflect(StartScreen.prototype, "StartScreen");
//# sourceMappingURL=StartScreen.js.map