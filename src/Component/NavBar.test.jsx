import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Provider } from "react-redux";
import { expect, test } from "vitest";
import { store } from "../redux/store";
import NavBar from "./NavBar";

const pharmacy = (id, address, coordinates) => ({
  properties: {
    id,
    name: id,
    address,
    phone: "",
    mask_adult: 5,
    mask_child: 0,
    updated: "2022/03/09 22:53:23",
  },
  geometry: { coordinates },
});
const renderNavBar = (props) =>
  render(
    <Provider store={store}>
      <NavBar stores={[]} failed={false} {...props} />
    </Provider>,
  );

test("selecting a city lists its stores and moves the map", async () => {
  renderNavBar({
    stores: [
      pharmacy("A", "新北市新店區", [121, 24]),
      pharmacy("B", "臺北市中正區", [122, 25]),
    ],
  });
  expect(screen.getByText("A")).toBeInTheDocument();

  await userEvent.selectOptions(screen.getAllByRole("combobox")[0], "臺北市");
  expect(screen.getByText("B")).toBeInTheDocument();
  expect(screen.queryByText("A")).not.toBeInTheDocument();
  expect(store.getState()).toEqual([25, 122]);
});

test("shows how old the data is", () => {
  renderNavBar({ stores: [pharmacy("A", "新北市新店區", [121, 24])] });
  expect(screen.getByText(/2022\/03\/09 22:53:23/)).toHaveTextContent("歷史資料");
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});

test("tells the user when loading failed", () => {
  renderNavBar({ failed: true });
  expect(screen.getByRole("alert")).toHaveTextContent("載入失敗");
  expect(screen.getByText(/能取得口罩的藥局有/)).toHaveTextContent("0家");
});
