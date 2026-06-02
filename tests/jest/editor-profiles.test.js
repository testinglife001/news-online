jest.mock("../../server/models/User", () => ({
  find: jest.fn(),
}));

jest.mock("../../server/models/PublisherProfile", () => ({
  findOneAndUpdate: jest.fn(),
}));

const User = require("../../server/models/User");
const PublisherProfile = require("../../server/models/PublisherProfile");
const controller = require("../../server/controllers/editorProfileController");

describe("editor profile selector", () => {
  const originalEnv = {
    DEFAULT_IMAGE_PUBLISHER: process.env.DEFAULT_IMAGE_PUBLISHER,
    DEFAULT_IMAGE_ORGANIZATION: process.env.DEFAULT_IMAGE_ORGANIZATION,
    DEFAULT_IMAGE_COPYRIGHT_OWNER: process.env.DEFAULT_IMAGE_COPYRIGHT_OWNER,
    DEFAULT_IMAGE_COPYRIGHT_URL: process.env.DEFAULT_IMAGE_COPYRIGHT_URL,
    DEFAULT_IMAGE_LICENSE_URL: process.env.DEFAULT_IMAGE_LICENSE_URL,
    SITE_NAME: process.env.SITE_NAME,
    SITE_URL: process.env.SITE_URL,
  };

  beforeEach(() => {
    process.env.DEFAULT_IMAGE_PUBLISHER = "News Online";
    process.env.DEFAULT_IMAGE_ORGANIZATION = "Audwit Media";
    process.env.DEFAULT_IMAGE_COPYRIGHT_OWNER = "Audwit Media";
    process.env.DEFAULT_IMAGE_COPYRIGHT_URL = "https://example.com/copyright";
    process.env.DEFAULT_IMAGE_LICENSE_URL = "https://example.com/license";
    process.env.SITE_NAME = "News Online";
    process.env.SITE_URL = "https://example.com";

    User.find.mockReturnValue({
      select: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue([
        {
          _id: "author-1",
          name: "Alice Reporter",
          email: "alice@example.com",
          role: "author",
          image: "",
          category: "news",
        },
      ]),
    });

    PublisherProfile.findOneAndUpdate.mockResolvedValue({
      _id: "publisher-1",
      name: "News Online",
      organization: "Audwit Media",
      websiteUrl: "https://example.com",
      logoUrl: "",
      copyrightOwner: "Audwit Media",
      copyrightUrl: "https://example.com/copyright",
      licenseName: "All Rights Reserved",
      licenseUrl: "https://example.com/license",
      source: "env-default",
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
    Object.assign(process.env, originalEnv);
  });

  test("returns author records and a site publisher profile", async () => {
    const req = {
      userInfo: {
        _id: "admin-1",
        name: "Admin User",
        email: "admin@example.com",
        role: "admin",
        image: "",
        category: "",
      },
    };
    const res = {
      json: jest.fn(),
      status: jest.fn().mockReturnThis(),
    };

    await controller.getEditorProfiles(req, res);

    expect(User.find).toHaveBeenCalledWith({ role: { $in: ["admin", "author"] } });
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({
        authors: [
          expect.objectContaining({
            id: "author-1",
            name: "Alice Reporter",
            email: "alice@example.com",
            role: "author",
          }),
        ],
        publishers: [
          expect.objectContaining({
            id: "publisher-1",
            name: "News Online",
            organization: "Audwit Media",
            copyrightOwner: "Audwit Media",
            copyrightUrl: "https://example.com/copyright",
            licenseUrl: "https://example.com/license",
          }),
        ],
        defaults: {
          authorProfileId: "admin-1",
          publisherProfileId: "publisher-1",
        },
        currentUser: expect.objectContaining({
          id: "admin-1",
          name: "Admin User",
          role: "admin",
        }),
      })
    );
  });
});
