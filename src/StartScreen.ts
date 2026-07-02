/**
 * 开始界面：背景 + 标题 + 开始/退出按钮
 */
class StartScreen extends egret.DisplayObjectContainer {

    /** 回调：点击开始按钮 */
    public onStart: () => void;
    /** 回调：点击退出按钮 */
    public onQuit: () => void;

    constructor() {
        super();
        this.addEventListener(egret.Event.ADDED_TO_STAGE, this.onAddToStage, this);
    }

    private onAddToStage(): void {
        const W = this.stage.stageWidth;
        const H = this.stage.stageHeight;

        // 背景
        const bg = new egret.Bitmap(RES.getRes("game_background_jpg"));
        bg.width = W;
        bg.height = H;
        this.addChild(bg);

        // 半透明遮罩让按钮更突出
        const mask = new egret.Shape();
        mask.graphics.beginFill(0x000000, 0.35);
        mask.graphics.drawRect(0, 0, W, H);
        mask.graphics.endFill();
        this.addChild(mask);

        // 标题
        const title = new egret.Bitmap(RES.getRes("game_title_png"));
        title.x = (W - title.width) / 2;
        title.y = H * 0.15;
        this.addChild(title);

        // 开始按钮
        const startBtn = this.createButton("button_start_png", W / 2, H * 0.52, () => {
            if (this.onStart) this.onStart();
        });
        this.addChild(startBtn);

        // 退出按钮
        const quitBtn = this.createButton("button_quit_png", W / 2, H * 0.67, () => {
            if (this.onQuit) this.onQuit();
        });
        this.addChild(quitBtn);
    }

    private createButton(resKey: string, cx: number, cy: number, onClick: () => void): egret.Bitmap {
        const btn = new egret.Bitmap(RES.getRes(resKey));
        btn.x = cx - btn.width / 2;
        btn.y = cy - btn.height / 2;
        btn.touchEnabled = true;
        btn.addEventListener(egret.TouchEvent.TOUCH_TAP, onClick, this);
        return btn;
    }
}
