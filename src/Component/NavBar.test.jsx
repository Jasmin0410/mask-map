import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { afterEach, expect, test, vi } from "vitest";
import { store } from "../redux/store";
import NavBar from "./NavBar";

const pharmacy = (id, address, coordinates) => ({
  properties: { id, name: id, address, phone: "", mask_adult: 5, mask_child: 0 },
  geometry: { coordinates },
});
const renderNavBar = () =>
  render(<Provider store={store}><NavBar /></Provider>);

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

test("selecting a city lists its stores and moves the map", async () => {
  const features = [
    pharmacy("A", "新北市新店區", [121, 24]),
    pharmacy("B", "臺北市中正區", [122, 25]),
  ];
  vi.stubGlobal("fetch", async () => ({ ok: true, json: async () => ({ features }) }));
  renderNavBar();
  expect(await screen.findByText("A")).toBeInTheDocument();

  await userEvent.selectOptions(screen.getAllByRole("combobox")[0], "臺北市");
  expect(screen.getByText("B")).toBeInTheDocument();
  expect(screen.queryByText("A")).not.toBeInTheDocument();
  expect(store.getState()).toEqual([25, 122]);
});

test("still renders when loading fails", async () => {
  const error = vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  renderNavBar();
  await waitFor(() => expect(error).toHaveBeenCalled());
  expect(screen.getByText(/能取得口罩的藥局有/)).toHaveTextContent("0家");
});
