import { LinePlot } from "scenerystack/bamboo";
import { describe, expect, it } from "vitest";
import { CircumstellarModel } from "../../../src/circumstellar/model/CircumstellarModel.js";
import { SHZ_STARS } from "../../../src/circumstellar/model/shzStars.js";
import { HRDiagramNode } from "../../../src/circumstellar/view/HRDiagramNode.js";
import { HabitableZonesPreferencesModel } from "../../../src/preferences/HabitableZonesPreferencesModel.js";

describe("whole path on the H-R diagram", () => {
  it("is off by default, follows the preference, and belongs to the selected star at any age", () => {
    const model = new CircumstellarModel();
    const { fullTrackVisibleProperty } = new HabitableZonesPreferencesModel();
    const diagram = new HRDiagramNode(model, fullTrackVisibleProperty);
    const plots = diagram.getSubtreeNodes().filter((node): node is LinePlot => node instanceof LinePlot);
    expect(plots).toHaveLength(3);
    const fullTrack = plots.find((plot) => plot.opacity < 1);
    const track = plots.find((plot) => plot.lineWidth === 2);
    if (!(fullTrack && track)) {
      throw new Error("expected the whole path (faint) and the path so far (thick)");
    }
    expect(fullTrack.visible).toBe(false);
    fullTrackVisibleProperty.value = true;
    expect(fullTrack.visible).toBe(true);

    for (const starIndex of [0, SHZ_STARS.length - 1]) {
      model.selectedStarIndexProperty.value = starIndex;
      const { dataTable } = SHZ_STARS[starIndex] as (typeof SHZ_STARS)[number];
      expect(fullTrack.dataSet).toHaveLength(dataTable.length);
      model.ageProperty.value = 0;
      // The zero-age point and the current one.
      expect(track.dataSet).toHaveLength(2);
      expect(fullTrack.dataSet).toHaveLength(dataTable.length);
    }
  });
});
