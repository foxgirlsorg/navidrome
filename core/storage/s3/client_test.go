package s3

import "testing"

func TestSplitPathAndNormalize(t *testing.T) {
	b, p, err := SplitPath("s3://music/cloud/pop/")
	if err != nil || b != "music" || p != "cloud/pop" {
		t.Fatalf("got %q %q %v", b, p, err)
	}
	// filepath.Join drops a slash from the scheme; it must still resolve
	b, p, err = SplitPath("s3:/music/cloud/a.flac")
	if err != nil || b != "music" || p != "cloud/a.flac" {
		t.Fatalf("got %q %q %v", b, p, err)
	}
	if IsS3Path("/music/cloud") || !IsS3Path("s3://x") {
		t.Fatal("IsS3Path wrong")
	}
	if _, _, err := SplitPath("file:///x"); err == nil {
		t.Fatal("expected error for other schemes")
	}
}
