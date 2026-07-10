import { describe, it, expect } from 'vitest';
import { feedbackFlex, type FeedbackData } from '../src/line/flex';
import { computeDay } from '../src/domain/calories';

// feedbackFlex 是純函式,重點測「尚無記錄」分支不得套用達標文案 —— 這是
// today.ts 修正的同一個假達標問題在渲染層的守衛 (intake=0 → deficit=tdee、met=true)。

const TDEE = 1500;
const TARGET = 400;

function build(intake: number, burn: number, settled: boolean): FeedbackData {
  return {
    headline: '今日進度',
    settled,
    result: computeDay({ tdee: TDEE, intake, exerciseBurn: burn, targetDeficit: TARGET }),
    intake,
    tdee: TDEE,
    exerciseBurn: burn,
    targetDeficit: TARGET,
    streak: 3,
  };
}

describe('feedbackFlex 尚無記錄守衛', () => {
  it('已結算 + 零記錄 → 顯示尚無記錄卡, 不出現假達標', () => {
    // WHY: 沒吃沒動時 computeDay 會算出 deficit=tdee、met=true;若照常渲染
    // 會慶祝「🎉 達標」,是假的成就。結算後的空白日必須誠實顯示未記錄。
    const flex = feedbackFlex(build(0, 0, true));
    const json = JSON.stringify(flex);

    expect(json).toContain('今天還沒有任何記錄');
    expect(json).not.toContain('達標!');
    expect(json).not.toContain(`${TDEE}`); // 不得把整份 tdee 當赤字秀出來
  });

  it('已結算 + 有攝取且達標 → 正常慶祝達標 (未誤傷正常路徑)', () => {
    // 攝取 1000 → 赤字 500 ≥ 目標 400 → 達標。
    const json = JSON.stringify(feedbackFlex(build(1000, 0, true)));
    expect(json).toContain('達標');
    expect(json).not.toContain('今天還沒有任何記錄');
  });

  it('進行中 + 零記錄 → 仍是前瞻邀請, 不套用尚無記錄卡', () => {
    // WHY: 白天還沒記不算異常,顯示「還可以吃 X 卡」邀請記錄即可,不誤導。
    const json = JSON.stringify(feedbackFlex(build(0, 0, false)));
    expect(json).toContain('還可以吃');
    expect(json).not.toContain('今天還沒有任何記錄');
  });
});
